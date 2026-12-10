// Rules of the roadmap board, shared by the Convex functions, the CLI functions and the page's
// optimistic state, so all three agree on what a move does.

export const STAGES = ["ideas", "backlog", "planning", "building", "shipped"] as const;
export type Stage = (typeof STAGES)[number];

export const SIZES = ["S", "S-M", "M", "M-L", "L", "XL"] as const;
export type Size = (typeof SIZES)[number];

export type Card = {
	_id: string;
	title: string;
	/** Only meaningful on top-level cards; children follow their top-level card. */
	stage: Stage;
	rank: number;
	parent_id?: string;
	summary?: string;
	notes?: string;
	size?: Size;
	spec?: string;
	plan?: string;
	pr?: number;
	needs?: string[];
	done?: boolean;
	done_at?: number;
	show_inside?: boolean;
	/** A Lucide icon name shown before the title. */
	icon?: string;
	created_at?: number;
	shipped_at?: number;
};

export type TreeCard = Card & { children: TreeCard[] };

/** A top-level card holds parts, which hold cards: three levels, numbered 0–2. */
const MAX_LEVEL = 2;

const byId = (cards: readonly Card[], id: string) => cards.find((c) => c._id === id);
const childrenOf = (cards: readonly Card[], id: string) =>
	cards.filter((c) => c.parent_id === id).sort((a, b) => a.rank - b.rank);

function levelOf(cards: readonly Card[], id: string): number {
	let level = 0;
	for (let c = byId(cards, id); c?.parent_id; c = byId(cards, c.parent_id)) level++;
	return level;
}

function subtree(cards: readonly Card[], id: string): string[] {
	return [id, ...childrenOf(cards, id).flatMap((c) => subtree(cards, c._id))];
}

export function topOf(cards: readonly Card[], id: string): Card {
	let card = byId(cards, id)!;
	while (card.parent_id) card = byId(cards, card.parent_id)!;
	return card;
}

export function depthBelow(cards: readonly Card[], id: string): 0 | 1 | 2 {
	const kids = childrenOf(cards, id);
	if (!kids.length) return 0;
	return kids.some((k) => childrenOf(cards, k._id).length) ? 2 : 1;
}

/** Whether a card can move under `parentId` (null = top level): no cycles, no fourth level. */
export function canPlace(cards: readonly Card[], id: string, parentId: string | null): boolean {
	if (parentId === null) return true;
	if (subtree(cards, id).includes(parentId)) return false;
	return levelOf(cards, parentId) + 1 + depthBelow(cards, id) <= MAX_LEVEL;
}

/** A rank between two neighbours (null = no neighbour on that side). */
export function rankBetween(before: number | null, after: number | null): number {
	if (before === null && after === null) return 0;
	if (before === null) return after! - 1;
	if (after === null) return before + 1;
	// Equal neighbours (two quick moves before a save came back) still get an order.
	if (after <= before) return before + 0.5;
	return (before + after) / 2;
}

export type GroupPlan =
	| { kind: "append"; parent: string }
	| { kind: "new"; stage: Stage; rank: number; children: [string, string] }
	| null;

/**
 * What dropping `dragged` onto `target` does: join the target when it's a feature, or make a new
 * feature in a loose top-level target's place holding both. Null when the drop isn't allowed.
 */
export function groupPlan(cards: readonly Card[], dragged: string, target: string): GroupPlan {
	if (dragged === target) return null;
	const t = byId(cards, target);
	if (!t || !byId(cards, dragged)) return null;

	if (childrenOf(cards, target).length) {
		return canPlace(cards, dragged, target) ? { kind: "append", parent: target } : null;
	}
	if (t.parent_id || depthBelow(cards, dragged) > 1) return null;
	return { kind: "new", stage: t.stage, rank: t.rank, children: [target, dragged] };
}

export type UngroupPlan = {
	moves: { id: string; parent_id: string | null; stage: Stage; rank: number }[];
	remove: string;
	/** Needs links that pointed at the removed feature, without it. */
	stripNeeds: { id: string; needs: string[] }[];
};

/** Lifts a feature's children to where the feature is, right after it, and removes it. */
export function ungroupPlan(cards: readonly Card[], featureId: string): UngroupPlan {
	const feature = byId(cards, featureId)!;
	const parent = feature.parent_id ?? null;
	const stage = topOf(cards, featureId).stage;
	const siblings = parent
		? childrenOf(cards, parent)
		: cards.filter((c) => !c.parent_id && c.stage === stage).sort((a, b) => a.rank - b.rank);
	const next = siblings[siblings.findIndex((c) => c._id === featureId) + 1];
	const kids = childrenOf(cards, featureId);
	const end = next?.rank ?? feature.rank + kids.length + 1;
	const step = (end - feature.rank) / (kids.length + 1);

	return {
		moves: kids.map((k, i) => ({
			id: k._id,
			parent_id: parent,
			stage,
			rank: feature.rank + step * (i + 1)
		})),
		remove: featureId,
		stripNeeds: cards
			.filter((c) => c.needs?.includes(featureId))
			.map((c) => ({ id: c._id, needs: c.needs!.filter((n) => n !== featureId) }))
	};
}

export type DeletionPlan = { remove: string[]; stripNeeds: { id: string; needs: string[] }[] };

/** Deleting a card takes everything inside it, and every Needs link pointing into that. */
export function deletionPlan(cards: readonly Card[], id: string): DeletionPlan {
	const remove = subtree(cards, id);
	const gone = new Set(remove);
	const stripNeeds = cards
		.filter((c) => !gone.has(c._id) && c.needs?.some((n) => gone.has(n)))
		.map((c) => ({ id: c._id, needs: c.needs!.filter((n) => !gone.has(n)) }));
	return { remove, stripNeeds };
}

/** Done and total leaf cards under a card, and how many of its children are parts. */
export function progress(
	cards: readonly Card[],
	id: string
): { done: number; total: number; parts: number } {
	const leaves = subtree(cards, id)
		.slice(1)
		.filter((c) => !childrenOf(cards, c).length)
		.map((c) => byId(cards, c)!);
	return {
		done: leaves.filter((c) => c.done).length,
		total: leaves.length,
		parts: childrenOf(cards, id).filter((c) => childrenOf(cards, c._id).length).length
	};
}

/** Ready once every card it needs has shipped, judged by that card's top-level card. */
export function isReady(cards: readonly Card[], id: string): boolean {
	const needs = byId(cards, id)?.needs ?? [];
	return needs.every((n) => !byId(cards, n) || topOf(cards, n).stage === "shipped");
}

export function stageChange(
	stage: Stage,
	now: number
): { stage: Stage; shipped_at: number | undefined } {
	return { stage, shipped_at: stage === "shipped" ? now : undefined };
}

export function buildBoard(cards: readonly Card[]): Record<Stage, TreeCard[]> {
	const tree = (card: Card): TreeCard => ({
		...card,
		children: childrenOf(cards, card._id).map(tree)
	});
	const top = cards.filter((c) => !c.parent_id).sort((a, b) => a.rank - b.rank);
	return Object.fromEntries(
		STAGES.map((stage) => [stage, top.filter((c) => c.stage === stage).map(tree)])
	) as Record<Stage, TreeCard[]>;
}

/* ---------------------------------- */
/* Moving the old artifact backlog in */
/* ---------------------------------- */

/** A feature or an item as the old claude.ai artifact stored it. Only the fields used here. */
export type ArtifactFeature = {
	title: string;
	summary?: string;
	stage?: string;
	rank?: number;
	size?: string;
	spec?: string;
	plan?: string;
	pr?: string | number;
	shippedAt?: string | null;
	createdAt?: string;
};
export type ArtifactItem = {
	title: string;
	notes?: string;
	why?: string;
	feature?: string | null;
	status?: string;
	rank?: number;
	doneAt?: string | null;
	createdAt?: string;
};

/** A card to insert; `parent` names another row's `key`. */
export type ImportRow = {
	key: string;
	parent?: string;
	card: Omit<Card, "_id" | "parent_id">;
};

const day = (date: string | null | undefined) => {
	const ms = date ? Date.parse(date) : NaN;
	return Number.isNaN(ms) ? undefined : ms;
};
const text = (value: string | undefined) => value?.trim() || undefined;
const isSize = (value: string | undefined): value is Size => SIZES.includes(value as Size);

/**
 * The artifact's features and items as roadmap cards. Stages: now → Building, next → the top of
 * Backlog, later → Backlog after those, idea → Ideas, shipped → Shipped. Feature items become its
 * cards; loose open items become ideas; loose done items become Shipped cards. Priority and the
 * old time/token estimates are dropped; `why` fills empty notes.
 */
export function mapArtifact(
	features: Record<string, ArtifactFeature>,
	items: Record<string, ArtifactItem>
): ImportRow[] {
	const STAGE_OF: Record<string, Stage> = {
		now: "building",
		next: "backlog",
		later: "backlog",
		idea: "ideas",
		shipped: "shipped"
	};
	const ORDER = ["now", "next", "later", "idea", "shipped"];
	const byRank = <T extends { rank?: number }>([, a]: [string, T], [, b]: [string, T]) =>
		(a.rank ?? 0) - (b.rank ?? 0);

	const rows: ImportRow[] = [];
	const nextRank: Partial<Record<Stage, number>> = {};
	const place = (stage: Stage) => (nextRank[stage] = (nextRank[stage] ?? -1) + 1);

	const sortedFeatures = Object.entries(features).sort(
		(a, b) => ORDER.indexOf(a[1].stage ?? "") - ORDER.indexOf(b[1].stage ?? "") || byRank(a, b)
	);
	for (const [key, f] of sortedFeatures) {
		const stage = STAGE_OF[f.stage ?? ""] ?? "ideas";
		const pr = Number(String(f.pr ?? "").replace(/\D/g, ""));
		rows.push({
			key,
			card: {
				title: f.title,
				stage,
				rank: place(stage),
				summary: text(f.summary),
				size: isSize(f.size) ? f.size : undefined,
				spec: text(f.spec),
				plan: text(f.plan),
				pr: pr > 0 ? pr : undefined,
				created_at: day(f.createdAt),
				shipped_at: stage === "shipped" ? day(f.shippedAt) : undefined
			}
		});
	}

	const sortedItems = Object.entries(items).sort(byRank);
	for (const [key, item] of sortedItems) {
		const done = item.status === "done";
		const notes = text(item.notes) ?? text(item.why);
		const base = { title: item.title, notes, created_at: day(item.createdAt) };
		if (item.feature && features[item.feature]) {
			const parent = item.feature;
			const siblings = rows.filter((r) => r.parent === parent).length;
			rows.push({
				key,
				parent,
				card: {
					...base,
					stage: "ideas",
					rank: siblings,
					done,
					done_at: done ? day(item.doneAt) : undefined
				}
			});
		} else if (done) {
			rows.push({
				key,
				card: { ...base, stage: "shipped", rank: place("shipped"), shipped_at: day(item.doneAt) }
			});
		} else {
			rows.push({ key, card: { ...base, stage: "ideas", rank: place("ideas") } });
		}
	}

	// Leave undefined fields out, so they read as missing rather than set.
	return rows.map((r) => ({
		...r,
		card: Object.fromEntries(
			Object.entries(r.card).filter(([, v]) => v !== undefined)
		) as ImportRow["card"]
	}));
}

/** A Lucide icon name, like "git-pull-request": lowercase words joined by dashes. */
export function isIconName(name: string): boolean {
	return /^[a-z0-9]+(-[a-z0-9]+)*$/.test(name);
}
