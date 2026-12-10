import { describe, expect, it } from "vitest";
import { matches } from "./search";
import type { TreeCard } from "$convex/lib/roadmap";

const card = (title: string, fields: Partial<TreeCard> = {}): TreeCard => ({
	_id: title,
	title,
	stage: "ideas",
	rank: 0,
	children: [],
	...fields
});

describe("matches", () => {
	it("finds text in the title, summary or notes, ignoring case", () => {
		expect(matches(card("Phone pass"), "PHONE")).toBe(true);
		expect(matches(card("x", { summary: "drag motion" }), "motion")).toBe(true);
		expect(matches(card("x", { notes: "uses gestures" }), "gesture")).toBe(true);
		expect(matches(card("x"), "nothing")).toBe(false);
	});

	it("a feature matches when a card inside it does", () => {
		expect(matches(card("Feature", { children: [card("keybinds")] }), "keybind")).toBe(true);
	});

	it("an empty query matches everything", () => {
		expect(matches(card("x"), "  ")).toBe(true);
	});
});
