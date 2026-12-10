import type { DragTarget } from "@brskins/ui/sortable";
import {
	STAGES,
	canPlace,
	groupPlan,
	rankBetween,
	type Card,
	type Stage
} from "$convex/lib/roadmap";
import type { Op } from "./board.svelte";

/** Sortable list ids: a column is its stage; the cards inside a card are `in:<id>`. */
export const insideList = (id: string) => `in:${id}`;

export function listRef(list: string): { parent: string | null; stage: Stage | null } {
	if (list.startsWith("in:")) return { parent: list.slice(3), stage: null };
	if (!STAGES.includes(list as Stage)) throw new Error(`Unknown roadmap list "${list}"`);
	return { parent: null, stage: list as Stage };
}

/** A list's cards in order, leaving the dragged one out. */
function siblings(cards: readonly Card[], list: string, dragged: string): Card[] {
	const { parent, stage } = listRef(list);
	return cards
		.filter(
			(c) =>
				c._id !== dragged && (parent ? c.parent_id === parent : !c.parent_id && c.stage === stage)
		)
		.sort((a, b) => a.rank - b.rank);
}

/** The rank that puts a card at `index` of a list (the index counts the other cards). */
export function rankAt(
	cards: readonly Card[],
	list: string,
	dragged: string,
	index: number
): number {
	const others = siblings(cards, list, dragged);
	return rankBetween(others[index - 1]?.rank ?? null, others[index]?.rank ?? null);
}

/** "name": dropping onto a loose card makes a new feature, which needs a name first. */
export type DropResult = Op | { kind: "name"; dragged: string; target: string } | null;

/** What a drop does to the board, or null when it isn't allowed. */
export function dropOp(cards: readonly Card[], dragged: string, to: DragTarget): DropResult {
	if (to.kind === "onto") {
		const plan = groupPlan(cards, dragged, to.item);
		if (!plan) return null;
		if (plan.kind === "new") return { kind: "name", dragged, target: to.item };
		return { kind: "group", dragged, target: to.item, tempId: crypto.randomUUID() };
	}

	const { parent, stage } = listRef(to.list);
	if (!canPlace(cards, dragged, parent)) return null;
	const rank = rankAt(cards, to.list, dragged, to.index);
	return parent
		? { kind: "move", id: dragged, parent_id: parent, rank }
		: { kind: "move", id: dragged, parent_id: null, stage: stage!, rank };
}
