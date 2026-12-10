import { describe, expect, it } from "vitest";
import { RoadmapBoard } from "./board.svelte";
import type { Card } from "$convex/lib/roadmap";

const make = (_id: string, fields: Partial<Card> = {}): Card => ({
	_id,
	title: _id,
	stage: "backlog",
	rank: 0,
	...fields
});

describe("RoadmapBoard", () => {
	it("apply move re-ranks between neighbours", () => {
		const board = new RoadmapBoard([
			make("a", { rank: 1 }),
			make("b", { rank: 2 }),
			make("c", { rank: 3 })
		]);
		board.apply({ kind: "move", id: "c", parent_id: null, stage: "backlog", rank: 1.5 });
		expect(board.columns.backlog.map((c) => c._id)).toEqual(["a", "c", "b"]);
	});

	it("apply move into another stage stamps shipped", () => {
		const board = new RoadmapBoard([make("a")]);
		board.apply({ kind: "move", id: "a", parent_id: null, stage: "shipped", rank: 0 });
		expect(board.columns.shipped[0].shipped_at).toBeTypeOf("number");
	});

	it("apply group new creates a feature in the target's place", () => {
		const board = new RoadmapBoard([
			make("x", { stage: "ideas", rank: 4 }),
			make("y", { stage: "ideas", rank: 9 })
		]);
		board.apply({ kind: "group", dragged: "y", target: "x", title: "Both", tempId: "tmp" });
		const [feature] = board.columns.ideas;
		expect(feature).toMatchObject({ _id: "tmp", title: "Both", rank: 4 });
		expect(feature.children.map((c) => c._id)).toEqual(["x", "y"]);
	});

	it("apply remove takes the subtree and strips needs", () => {
		const board = new RoadmapBoard([
			make("f"),
			make("k", { parent_id: "f" }),
			make("w", { rank: 1, needs: ["f"] })
		]);
		board.apply({ kind: "remove", id: "f" });
		expect(board.cards.map((c) => c._id)).toEqual(["w"]);
		expect(board.cards[0].needs).toEqual([]);
	});

	it("reset replaces local state", () => {
		const board = new RoadmapBoard([make("a")]);
		board.reset([make("b")]);
		expect(board.cards.map((c) => c._id)).toEqual(["b"]);
	});
});
