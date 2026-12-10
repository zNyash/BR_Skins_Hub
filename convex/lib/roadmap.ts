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
		remove: featureId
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
