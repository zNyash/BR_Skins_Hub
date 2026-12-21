import type { Card, Stage } from "$convex/lib/roadmap";

const NEXT_COUNT = 3;

/** Home's glance at the roadmap: every top-level card being built, and the first few planned. */
export function homeRoadmap(cards: readonly Card[]): { now: Card[]; next: Card[] } {
	const inStage = (stage: Stage) =>
		cards.filter((c) => !c.parent_id && c.stage === stage).sort((a, b) => a.rank - b.rank);
	return { now: inStage("building"), next: inStage("planning").slice(0, NEXT_COUNT) };
}
