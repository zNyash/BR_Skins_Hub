import { STAGES, canPlace, groupPlan, type Card, type Stage } from "$convex/lib/roadmap";

export type MenuChoices = {
	/** Stages it can move to (a card inside a feature can move out to any). */
	stages: Stage[];
	/** Features it can join. */
	addTo: string[];
	/** Loose cards it can make a new feature with. */
	groupWith: string[];
	/** Cards it can wait on; only top-level cards have Needs. */
	needs: string[];
	canUngroup: boolean;
};

/** What a card's ⋯ menu offers, by the same rules the drag and Convex use. */
export function menuChoices(cards: readonly Card[], id: string): MenuChoices {
	const card = cards.find((c) => c._id === id);
	if (!card) return { stages: [], addTo: [], groupWith: [], needs: [], canUngroup: false };

	const top = cards.filter((c) => !c.parent_id && c._id !== id);
	const hasChildren = (cid: string) => cards.some((c) => c.parent_id === cid);

	return {
		stages: card.parent_id ? [...STAGES] : STAGES.filter((s) => s !== card.stage),
		addTo: top
			.filter((c) => hasChildren(c._id) && c._id !== card.parent_id && canPlace(cards, id, c._id))
			.map((c) => c._id),
		groupWith: top
			.filter((c) => !hasChildren(c._id) && groupPlan(cards, id, c._id)?.kind === "new")
			.map((c) => c._id),
		needs: card.parent_id ? [] : top.map((c) => c._id),
		canUngroup: hasChildren(id)
	};
}
