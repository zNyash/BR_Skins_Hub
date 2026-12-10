import { describe, expect, it } from "vitest";
import { menuChoices } from "./menu";
import type { Card } from "$convex/lib/roadmap";

const make = (_id: string, fields: Partial<Card> = {}): Card => ({
	_id,
	title: _id,
	stage: "backlog",
	rank: 0,
	...fields
});

const cards = [
	make("L", { stage: "ideas" }),
	make("M", { stage: "ideas", rank: 1 }),
	make("F", { stage: "planning" }),
	make("f1", { parent_id: "F" }),
	make("G"),
	make("g1", { parent_id: "G" }),
	make("g2", { parent_id: "g1" })
];

describe("menuChoices", () => {
	it("a loose top card moves to the other stages and joins features or loose cards", () => {
		const m = menuChoices(cards, "L");
		expect(m.stages).toEqual(["backlog", "planning", "building", "shipped"]);
		expect(m.addTo).toEqual(["F", "G"]);
		expect(m.groupWith).toEqual(["M"]);
		expect(m.needs).toEqual(["M", "F", "G"]);
		expect(m.canUngroup).toBe(false);
	});

	it("a card inside a feature can move out to any stage, and not into its own feature again", () => {
		const m = menuChoices(cards, "f1");
		expect(m.stages).toEqual(["ideas", "backlog", "planning", "building", "shipped"]);
		expect(m.addTo).toEqual(["G"]);
		expect(m.needs).toEqual([]);
	});

	it("a feature with parts can't join anything, but can ungroup", () => {
		const m = menuChoices(cards, "G");
		expect(m.addTo).toEqual([]);
		expect(m.groupWith).toEqual([]);
		expect(m.canUngroup).toBe(true);
	});
});
