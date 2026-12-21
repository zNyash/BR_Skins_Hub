import { expect, it } from "vitest";
import type { Card } from "$convex/lib/roadmap";
import { homeRoadmap } from "./home-roadmap";

const card = (id: string, stage: Card["stage"], rank: number, parent_id?: string) =>
	({ _id: id, title: id, stage, rank, parent_id }) as Card;

it("takes every top-level Building card and the first three Planning ones, by rank", () => {
	const cards = [
		card("b2", "building", 2),
		card("b1", "building", 1),
		card("p4", "planning", 4),
		card("p1", "planning", 1),
		card("p3", "planning", 3),
		card("p2", "planning", 2),
		card("child", "planning", 0, "p1"),
		card("x", "backlog", 0)
	];
	const r = homeRoadmap(cards);
	expect(r.now.map((c) => c._id)).toEqual(["b1", "b2"]);
	expect(r.next.map((c) => c._id)).toEqual(["p1", "p2", "p3"]);
});
