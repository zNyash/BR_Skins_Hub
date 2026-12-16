import type { DragTarget, SortableOptions } from "@brskins/ui/sortable";
import { groupPlan, type Card } from "$convex/lib/roadmap";
import { dropOp, rankAt } from "./drag";
import type { Position, RoadmapBoard } from "./board.svelte";

export const PLACEHOLDER = "__placeholder";

/**
 * Drag-and-drop for every roadmap list (columns and the lists inside cards), all one sortable
 * group. Inside its own list a card reorders live and saves on drop; anywhere else the list it's
 * heading to shows a placeholder row, and the drop saves a move or a group.
 */
export class BoardDrag {
	over = $state<DragTarget | null>(null);
	/** A drop onto a loose card waiting for the new feature's name. */
	naming = $state<{ dragged: string; target: string } | null>(null);
	/** The card whose ⋯ menu is open; a touch hold released without moving opens it. */
	menuFor = $state<string | null>(null);
	/** The dragged card's height, so the landing slot is the size of what lands there. */
	draggedHeight = $state(48);
	/** Where the dragged card was when the drag started, for undo. */
	private start: Position | null = null;
	/** Shows the next column when a dragged card is held at the screen's edge (phone). */
	edge: ((direction: -1 | 1) => void) | null = null;

	constructor(private board: RoadmapBoard) {}

	options(
		list: string,
		items: () => Card[],
		extra: Partial<SortableOptions> = {}
	): SortableOptions {
		const board = this.board;
		return {
			disabled: board.readOnly,
			group: "roadmap",
			list,
			canNest: (dragged, target) => groupPlan(board.cards, dragged, target) !== null,
			onMove: (from, to) => {
				const id = items()[from]?._id;
				if (!id) return;
				const rank = rankAt(board.cards, list, id, to);
				const card = board.cards.find((c) => c._id === id)!;
				board.apply({
					kind: "move",
					id,
					parent_id: card.parent_id ?? null,
					stage: card.stage,
					rank
				});
			},
			onDrop: (_from, to) => {
				const card = items()[to];
				if (!card) return;
				board.save(
					{
						kind: "move",
						id: card._id,
						parent_id: card.parent_id ?? null,
						stage: card.stage,
						rank: card.rank
					},
					this.start
				);
			},
			onOver: (target) => (this.over = target),
			onPress: (item) => (this.menuFor = item),
			onEdge: (direction) => this.edge?.(direction),
			onStart: (item) => {
				this.start = board.position(item);
				const el = document.querySelector(`[data-sortable-item="${CSS.escape(item)}"]`);
				this.draggedHeight = el?.getBoundingClientRect().height || 48;
			},
			onTransfer: ({ item, to }) => {
				const result = dropOp(board.cards, item, to);
				if (!result) return;
				if (result.kind === "name") this.naming = result;
				else board.save(result, this.start);
			},
			...extra
		};
	}

	/** A list's rows with the placeholder spliced in where a card from elsewhere would land. */
	rows<T extends Card>(list: string, items: T[]): (T | typeof PLACEHOLDER)[] {
		const rows: (T | typeof PLACEHOLDER)[] = [...items];
		if (this.over?.kind === "between" && this.over.list === list) {
			rows.splice(this.over.index, 0, PLACEHOLDER);
		}
		return rows;
	}
}
