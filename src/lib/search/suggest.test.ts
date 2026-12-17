import { describe, expect, it } from "vitest";
import { suggest, type Suggestion } from "./suggest";
import type { ListConfig } from "./types";
import type { TKey } from "$lib/i18n/dict";

// Plain words stand in for keys: a missing key reads as itself.
const k = (text: string) => text as TKey;

type Item = { name: string; tags: string[] };

const base: ListConfig<Item> = {
	keys: ["name"],
	fields: [
		{
			key: "updated",
			kind: "date",
			get: () => 0,
			description: k("When it last changed"),
			example: "updated:after(2026-10)"
		},
		{
			key: "downloads",
			kind: "number",
			get: () => 0,
			description: k("How many times it was downloaded"),
			example: "downloads:over(100)"
		},
		{
			key: "tag",
			kind: "text",
			get: (i) => i.tags,
			description: k("Has this tag"),
			example: "tag:anime"
		},
		{
			key: "is",
			kind: "enum",
			values: [
				{ value: "no-skins", label: k("No skins"), test: () => true },
				{ value: "hidden", label: k("Hidden"), test: () => true }
			],
			description: k("Needs attention"),
			example: "is:no-skins"
		},
		{
			key: "has",
			kind: "has",
			things: [
				{
					value: "setup",
					label: k("Setup"),
					test: () => true,
					kinds: [
						{ value: "mouse", label: k("mouse"), test: () => true },
						{ value: "keyboard", label: k("keyboard"), test: () => true }
					]
				},
				{ value: "players", label: k("Players"), test: () => true, count: () => 0 }
			],
			description: k("Has a setup"),
			example: "has:setup:mouse"
		}
	],
	sorts: [
		{
			key: "name",
			label: k("Name"),
			dir: "asc",
			words: { asc: k("A–Z"), desc: k("Z–A") },
			compare: (a, b) => a.name.localeCompare(b.name)
		},
		{ key: "updated", label: k("Updated"), dir: "desc", compare: () => 0 }
	],
	defaultSort: "name"
};
const items: Item[] = [
	{ name: "alpha", tags: ["std", "mania"] },
	{ name: "alpine", tags: ["standard"] },
	{ name: "beta", tags: ["taiko"] }
];
const cards = (text: string, caret = text.length, list = items) =>
	suggest(text, caret, base, list).filter(
		(s): s is Extract<Suggestion, { kind: "card" }> => s.kind === "card"
	);
const inserts = (text: string, caret = text.length, list = items) =>
	cards(text, caret, list).map((c) => c.insert);

describe("key cards", () => {
	it("shows every filter as a card on an empty bar, with what it does and an example", () => {
		expect(inserts("")).toEqual(["sort:", "updated:", "downloads:", "tag:", "is:", "has:"]);
		expect(cards("").find((c) => c.insert === "downloads:")).toMatchObject({
			label: "downloads:",
			description: "How many times it was downloaded",
			example: "downloads:over(100)"
		});
		expect(cards("").find((c) => c.insert === "sort:")).toMatchObject({
			description: "Order the list",
			example: "sort:updated"
		});
	});
});

describe("value cards", () => {
	it("offers before/after with the caret inside the parentheses, plus a date hint", () => {
		const r = suggest("updated:", 8, base, items);
		expect(r.filter((s) => s.kind === "card").map((s) => s.kind === "card" && s.insert)).toEqual([
			"updated:before()",
			"updated:after()"
		]);
		expect(r.find((s) => s.kind === "card")).toMatchObject({ caret: "updated:before(".length });
		expect(r.find((s) => s.kind === "hint")).toMatchObject({ examples: ["2026-10", "2026-10-05"] });
	});

	it("offers has: things, then a thing's kinds", () => {
		expect(inserts("has:")).toEqual(["has:setup", "has:players"]);
		expect(inserts("has:setup:")).toEqual(["has:setup:mouse", "has:setup:keyboard"]);
		expect(inserts("has:setup:k")).toEqual(["has:setup:keyboard"]);
		expect(inserts("!has:")).toEqual(["!has:setup", "!has:players"]);
	});

	it("offers distinct text values, exact first, then by prefix", () => {
		expect(inserts("tag:st")).toEqual(["tag:std", "tag:standard"]);
		const tagged = [
			{ name: "a", tags: ["neo-anime"] },
			{ name: "b", tags: ["anime-style"] },
			{ name: "c", tags: ["anime"] }
		];
		expect(inserts("tag:anime", 9, tagged)).toEqual([
			"tag:anime",
			"tag:anime-style",
			"tag:neo-anime"
		]);
	});
});

describe("deferred search bugs", () => {
	const at = (text: string, caret = text.length) => suggest(text, caret, base, items);
	const labels = (s: Suggestion[]) => s.map((x) => x.label);

	it("has:setup( shows no number hint: setup takes no count", () => {
		expect(at("has:setup(")).toEqual([]);
		expect(labels(at("has:players("))).toEqual(["A number"]);
	});

	it("keeps suggesting text values when one has a (", () => {
		const withParen = [...items, { name: "x", tags: ["std(old)"] }];
		expect(labels(suggest("tag:std(", 8, base, withParen))).toEqual(["std(old)"]);
	});

	it("offers no word card that would drop a typed value mid-token", () => {
		// Caret right after `downloads:`, with 100 already typed after it.
		expect(at("downloads:100", "downloads:".length)).toEqual([]);
		expect(labels(at("updated:2026-10", "updated:".length))).toEqual([
			"Or a date: a year, month or day"
		]);
	});
});
