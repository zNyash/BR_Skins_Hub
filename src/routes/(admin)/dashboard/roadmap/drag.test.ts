import { describe, expect, it } from "vitest";
import { dropOp, insideList, listRef } from "./drag";
import type { Card } from "$convex/lib/roadmap";

const make = (_id: string, fields: Partial<Card> = {}): Card => ({
	_id,
	title: _id,
	stage: "backlog",
	rank: 0,
	...fields
});

const cards = [
	make("a", { rank: 1 }),
	make("b", { rank: 2 }),
	make("c", { rank: 3 }),
	make("i", { stage: "ideas", rank: 1 }),
	make("j", { stage: "ideas", rank: 2 }),
	make("F", { stage: "planning", rank: 1 }),
	make("f1", { parent_id: "F", rank: 1 }),
	make("f2", { parent_id: "F", rank: 2 })
];

describe("listRef", () => {
	it("reads a column and an inside list", () => {
		expect(listRef("backlog")).toEqual({ parent: null, stage: "backlog" });
		expect(listRef(insideList("F"))).toEqual({ parent: "F", stage: null });
	});
});

describe("dropOp", () => {
	it("between two cards of another column moves it there with a rank between them", () => {
		expect(dropOp(cards, "i", { kind: "between", list: "backlog", index: 1 })).toEqual({
			kind: "move",
			id: "i",
			parent_id: null,
			stage: "backlog",
			rank: 1.5
		});
	});

	it("at the end of a column ranks it after the last card", () => {
		const op = dropOp(cards, "i", { kind: "between", list: "backlog", index: 3 });
		expect(op).toMatchObject({ stage: "backlog", rank: 4 });
	});

	it("into an inside list moves it under that card", () => {
		expect(dropOp(cards, "a", { kind: "between", list: insideList("F"), index: 1 })).toEqual({
			kind: "move",
			id: "a",
			parent_id: "F",
			rank: 1.5
		});
	});

	it("out of a feature into a column lifts it to the top level", () => {
		expect(dropOp(cards, "f1", { kind: "between", list: "ideas", index: 0 })).toMatchObject({
			parent_id: null,
			stage: "ideas",
			rank: 0
		});
	});

	it("onto a loose card asks for the new feature's name", () => {
		expect(dropOp(cards, "j", { kind: "onto", list: "ideas", index: 0, item: "i" })).toEqual({
			kind: "name",
			dragged: "j",
			target: "i"
		});
	});

	it("onto a feature joins it", () => {
		const op = dropOp(cards, "a", { kind: "onto", list: "planning", index: 0, item: "F" });
		expect(op).toMatchObject({ kind: "group", dragged: "a", target: "F" });
	});

	it("a drop that would nest too deep does nothing", () => {
		// F holds cards; f1 can't take F, and an inside list of f1 is a third level for F.
		expect(
			dropOp(cards, "F", { kind: "onto", list: insideList("F"), index: 0, item: "f1" })
		).toBeNull();
		expect(dropOp(cards, "F", { kind: "between", list: insideList("f1"), index: 0 })).toBeNull();
	});
});
