import type { TreeCard } from "$convex/lib/roadmap";

/** Plain text in a card's title, summary or notes, or in any card inside it. */
export function matches(card: TreeCard, query: string): boolean {
	const q = query.trim().toLowerCase();
	if (!q) return true;
	const text = [card.title, card.summary, card.notes].join(" ").toLowerCase();
	return text.includes(q) || card.children.some((c) => matches(c, q));
}
