import { invalidate } from "$app/navigation";
import { SvelteMap } from "svelte/reactivity";
import { toast } from "svelte-sonner";
import {
	buildBoard,
	deletionPlan,
	groupPlan,
	stageChange,
	ungroupPlan,
	type Card,
	type Size,
	type Stage
} from "$convex/lib/roadmap";
import { request } from "$lib/api";

export type CardPatch = {
	title?: string;
	summary?: string | null;
	notes?: string | null;
	size?: Size | null;
	spec?: string | null;
	plan?: string | null;
	pr?: number | null;
	needs?: string[];
	done?: boolean;
	show_inside?: boolean;
	icon?: string | null;
};

/** The fields typed as text; a failed save must not lose what's in them. */
const TEXT_FIELDS = ["title", "summary", "notes", "spec", "plan", "pr"] as const;
export type TextField = (typeof TEXT_FIELDS)[number];

/** One change to the board. `tempId` names a card the server hasn't created yet. */
export type Op =
	| {
			kind: "create";
			tempId: string;
			title: string;
			stage: Stage;
			parent_id?: string;
			first?: boolean;
	  }
	| { kind: "update"; id: string; patch: CardPatch }
	| { kind: "move"; id: string; parent_id: string | null; stage?: Stage; rank: number }
	| { kind: "group"; dragged: string; target: string; title?: string; tempId: string }
	| { kind: "ungroup"; id: string }
	| { kind: "remove"; id: string };

/** The fields of an `Op` that name a card already on the board. */
const ID_FIELDS = ["id", "parent_id", "dragged", "target"] as const;

type Created = { id?: string; feature?: string };

type OpOf<Kind extends Op["kind"]> = Extract<Op, { kind: Kind }>;

/** Where a card sits: what undo puts back. */
export type Position = { parent_id: string | null; stage: Stage; rank: number };

/** How many moves undo remembers. */
const HISTORY = 10;

/**
 * The board's cards, changed locally first and saved after (instant save). Local changes run the
 * same rules as Convex (`$convex/lib/roadmap`), so what shows is what the server will store; a
 * failed save reloads the stored board.
 */
export class RoadmapBoard {
	cards = $state<Card[]>([]);
	columns = $derived(buildBoard(this.cards));

	/** Without roadmap.edit (Admins) the board only shows: no controls, and nothing is saved. */
	readonly readOnly: boolean;

	constructor(cards: Card[], readOnly = false) {
		this.cards = cards;
		this.readOnly = readOnly;
	}

	// Moves only, for this page's lifetime: enough to put back something moved by mistake.
	private undoStack: { id: string; before: Position; after: Position }[] = [];
	private redoStack: { id: string; before: Position; after: Position }[] = [];

	position(id: string): Position | null {
		const c = this.cards.find((x) => x._id === id);
		return c ? { parent_id: c.parent_id ?? null, stage: c.stage, rank: c.rank } : null;
	}

	/** Puts the last move back. False when there's nothing to undo. */
	async undo(): Promise<boolean> {
		if (this.readOnly) return false;
		const entry = this.undoStack.pop();
		if (!entry) return false;
		this.redoStack.push(entry);
		await this.commit({ kind: "move", ...entry.before, id: this.currentId(entry.id) });
		return true;
	}

	/** Moves again what undo put back. False when there's nothing to redo. */
	async redo(): Promise<boolean> {
		if (this.readOnly) return false;
		const entry = this.redoStack.pop();
		if (!entry) return false;
		this.undoStack.push(entry);
		await this.commit({ kind: "move", ...entry.after, id: this.currentId(entry.id) });
		return true;
	}

	/** Cards being created, by temporary id: the real one once it returns, null if it failed. */
	private creations = new SvelteMap<string, Promise<string | null>>();
	private realIds = new SvelteMap<string, string>();

	/** The id the board holds the card under, for one remembered by its temporary id. */
	private currentId(id: string): string {
		return this.card(id)?._id ?? id;
	}

	/** The card by its id, or by the temporary one it had before its create returned. */
	card(id: string): Card | undefined {
		const real = this.realIds.get(id);
		return this.cards.find((c) => c._id === id || c._id === real);
	}

	/** The server hasn't saved this card yet, so it can't be dragged. */
	isNew(id: string): boolean {
		return this.creations.has(id);
	}

	/** Typed values whose save failed, by card. The drawer shows them over the stored ones. */
	private unsaved = new SvelteMap<string, CardPatch>();

	unsavedText(id: string): CardPatch {
		return this.unsaved.get(id) ?? {};
	}

	/** A newer value of the field exists (typed or being saved), so the failed one is dropped. */
	dropUnsaved(id: string, field: TextField) {
		delete this.unsaved.get(id)?.[field];
	}

	/** `boardId` is the card as the board holds it, which may still be the temporary id. */
	private keepUnsaved(id: string, boardId: string, patch: CardPatch) {
		const card = this.cards.find((c) => c._id === boardId);
		if (!card) return;
		// A field the card no longer holds was changed again meanwhile: that save speaks for it.
		const lost = TEXT_FIELDS.filter(
			(field) => field in patch && (card[field] ?? null) === patch[field]
		);
		const values = Object.fromEntries(lost.map((field) => [field, patch[field]]));
		this.unsaved.set(id, { ...this.unsaved.get(id), ...values });
	}

	/** Saves still on their way; a reload that lands meanwhile would undo them on screen. */
	private savesInFlight = 0;
	private reloadWhenSettled = false;

	/** Takes the stored board, unless a save is in flight: then it reloads once they settle. */
	reset(cards: Card[]) {
		if (this.savesInFlight) {
			this.reloadWhenSettled = true;
			return;
		}
		this.cards = cards;
	}

	private patch(id: string, fields: Partial<Card>) {
		this.cards = this.cards.map((c) => (c._id === id ? { ...c, ...fields } : c));
	}

	private edgeRank(parent: string | null, stage: Stage, first: boolean): number {
		const ranks = this.cards
			.filter((c) => (parent ? c.parent_id === parent : !c.parent_id && c.stage === stage))
			.map((c) => c.rank);
		if (!ranks.length) return 0;
		return first ? Math.min(...ranks) - 1 : Math.max(...ranks) + 1;
	}

	apply(op: Op) {
		switch (op.kind) {
			case "create":
				return this.applyCreate(op);
			case "update":
				return this.applyUpdate(op);
			case "move":
				return this.applyMove(op);
			case "group":
				return this.applyGroup(op);
			case "ungroup":
				return this.applyUngroup(op);
			case "remove":
				return this.applyRemove(op);
		}
	}

	private applyCreate(op: OpOf<"create">) {
		const rank = this.edgeRank(op.parent_id ?? null, op.stage, !!op.first);
		const card: Card = {
			_id: op.tempId,
			title: op.title,
			stage: op.stage,
			rank,
			parent_id: op.parent_id,
			created_at: Date.now()
		};
		this.cards = [...this.cards, card];
	}

	private applyUpdate(op: OpOf<"update">) {
		const fields = Object.fromEntries(
			Object.entries(op.patch).map(([k, v]) => [k, v ?? undefined])
		) as Partial<Card>;
		if (op.patch.done !== undefined) fields.done_at = op.patch.done ? Date.now() : undefined;
		this.patch(op.id, fields);
	}

	private applyMove(op: OpOf<"move">) {
		const card = this.cards.find((c) => c._id === op.id);
		if (!card) return;
		if (op.parent_id) {
			this.patch(op.id, { parent_id: op.parent_id, rank: op.rank, shipped_at: undefined });
			return;
		}
		const stage = op.stage ?? card.stage;
		const shipped = stage === card.stage && !card.parent_id ? {} : stageChange(stage, Date.now());
		this.patch(op.id, { parent_id: undefined, rank: op.rank, stage, ...shipped });
	}

	private applyGroup(op: OpOf<"group">) {
		const plan = groupPlan(this.cards, op.dragged, op.target);
		if (!plan) return;
		if (plan.kind === "append") {
			const rank = this.edgeRank(plan.parent, "ideas", false);
			this.patch(op.dragged, { parent_id: plan.parent, rank, shipped_at: undefined });
			return;
		}
		const target = this.cards.find((c) => c._id === op.target)!;
		const feature: Card = {
			_id: op.tempId,
			title: op.title?.trim() || target.title,
			stage: plan.stage,
			rank: plan.rank,
			created_at: Date.now(),
			...(plan.stage === "shipped" ? { shipped_at: Date.now() } : {})
		};
		this.cards = [...this.cards, feature];
		plan.children.forEach((child, i) =>
			this.patch(child, { parent_id: op.tempId, rank: i, shipped_at: undefined })
		);
	}

	private applyUngroup(op: OpOf<"ungroup">) {
		const plan = ungroupPlan(this.cards, op.id);
		for (const m of plan.moves) {
			this.patch(m.id, {
				parent_id: m.parent_id ?? undefined,
				rank: m.rank,
				stage: m.stage,
				...(m.parent_id ? {} : stageChange(m.stage, Date.now()))
			});
		}
		this.removeCards([plan.remove], plan.stripNeeds);
	}

	private applyRemove(op: OpOf<"remove">) {
		const plan = deletionPlan(this.cards, op.id);
		this.removeCards(plan.remove, plan.stripNeeds);
	}

	/** Takes cards off the board, and out of the Needs of the ones that stay. */
	private removeCards(ids: string[], stripNeeds: { id: string; needs?: string[] }[]) {
		const stripped = Object.fromEntries(stripNeeds.map((s) => [s.id, s.needs]));
		this.cards = this.cards
			.filter((c) => !ids.includes(c._id))
			.map((c) => (c._id in stripped ? { ...c, needs: stripped[c._id] } : c));
	}

	/**
	 * Applies the change at once, then saves it; a failure shows why and reloads the stored board.
	 * Moves (and joining a feature) go into undo; `before` is where a drag started, since a live
	 * reorder has already moved the card by the time it's saved.
	 */
	async save(op: Op, before?: Position | null) {
		if (this.readOnly) return;
		const id = op.kind === "move" ? op.id : op.kind === "group" ? op.dragged : null;
		const from = id ? (before ?? this.position(id)) : null;
		const joins =
			op.kind === "group" && groupPlan(this.cards, op.dragged, op.target)?.kind === "append";
		const saving = this.commit(op);
		const to = id ? this.position(id) : null;
		if (id && from && to && (op.kind === "move" || joins) && !samePosition(from, to)) {
			this.undoStack.push({ id, before: from, after: to });
			if (this.undoStack.length > HISTORY) this.undoStack.shift();
			this.redoStack = [];
		}
		await saving;
	}

	private async sendCreation(op: Extract<Op, { kind: "create" | "group" }>) {
		let settle!: (id: string | null) => void;
		this.creations.set(op.tempId, new Promise((resolve) => (settle = resolve)));
		let realId: string | null = null;
		try {
			// A create answers with `id`, a group with the `feature` the card ended up in.
			const answer = (await this.sendWithRealIds(op)) as Created | undefined;
			realId = answer?.id ?? answer?.feature ?? null;
			if (realId) this.realIds.set(op.tempId, realId);
		} finally {
			settle(realId);
		}
	}

	/** Sends a change, first waiting for the real ids of cards it names that are still being created. */
	private async sendWithRealIds(op: Op): Promise<unknown> {
		const named = ID_FIELDS.flatMap((field) => {
			const creation = this.creations.get((op as Record<string, unknown>)[field] as string);
			return creation ? [{ field, creation }] : [];
		});
		if (!named.length) return send(op);

		const realIds: Record<string, string> = {};
		for (const { field, creation } of named) {
			const id = await creation;
			// The create failed and has said why; the reload takes the card away.
			if (id === null) return;
			realIds[field] = id;
		}
		return send({ ...op, ...realIds } as Op);
	}

	private async sendUpdate(op: Extract<Op, { kind: "update" }>) {
		const creation = this.creations.get(op.id);
		const id = creation ? await creation : op.id;
		// The create failed and has said why; the reload takes the card away.
		if (id === null) return;
		for (const field of TEXT_FIELDS) if (field in op.patch) this.dropUnsaved(id, field);
		try {
			await send({ ...op, id });
		} catch (e) {
			this.keepUnsaved(id, op.id, op.patch);
			throw e;
		}
	}

	private async commit(op: Op) {
		this.apply(op);
		this.savesInFlight++;
		// Created cards need their real ids, and a failure needs the stored board back.
		let reload = op.kind === "create" || op.kind === "group";
		try {
			if (op.kind === "update") await this.sendUpdate(op);
			else if (op.kind === "create" || op.kind === "group") await this.sendCreation(op);
			else await this.sendWithRealIds(op);
		} catch (e) {
			toast.error((e as Error).message);
			reload = true;
		} finally {
			this.savesInFlight--;
		}
		if (this.savesInFlight) {
			// The last save to settle reloads for everyone.
			this.reloadWhenSettled ||= reload;
			return;
		}
		if (reload || this.reloadWhenSettled) {
			this.reloadWhenSettled = false;
			await invalidate("app:roadmap");
		}
	}
}

function send(op: Op): Promise<unknown> {
	switch (op.kind) {
		case "create": {
			const { title, stage, parent_id, first } = op;
			return request("/api/roadmap", { method: "POST", body: { title, stage, parent_id, first } });
		}
		case "update":
			return request(`/api/roadmap/${op.id}`, { method: "PATCH", body: op.patch });
		case "move": {
			const { parent_id, stage, rank } = op;
			return request(`/api/roadmap/${op.id}/move`, {
				method: "POST",
				body: { parent_id, stage, rank }
			});
		}
		case "group":
			return request(`/api/roadmap/${op.dragged}/group`, {
				method: "POST",
				body: { target: op.target, title: op.title }
			});
		case "ungroup":
			return request(`/api/roadmap/${op.id}/ungroup`, { method: "POST" });
		case "remove":
			return request(`/api/roadmap/${op.id}`, { method: "DELETE" });
	}
}

const samePosition = (a: Position, b: Position) =>
	a.parent_id === b.parent_id && a.stage === b.stage && a.rank === b.rank;
