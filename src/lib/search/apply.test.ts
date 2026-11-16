import { describe, expect, it } from "vitest";
import { applyQuery } from "./apply";
import { parseQuery } from "./parse";
import type { ListConfig } from "./types";

type Item = {
	name: string;
	author?: string;
	tags: string[];
	downloads: number;
	updated: number;
	previous_usernames?: string[];
};
type Ctx = { hidden: Set<string> };

const day = (m: number, d: number) => new Date(2026, m - 1, d, 12).getTime();

const config: ListConfig<Item, Ctx> = {
	keys: ["name", "previous_usernames"],
	fields: [
		{ key: "author", kind: "text", get: (i) => i.author },
		{ key: "tag", kind: "text", get: (i) => i.tags },
		{ key: "player", kind: "text", get: (i) => [i.name, ...(i.previous_usernames ?? [])] },
		{ key: "downloads", kind: "number", get: (i) => i.downloads },
		{ key: "updated", kind: "date", get: (i) => i.updated },
		{
			key: "is",
			kind: "enum",
			values: [{ value: "hidden", label: "Hidden", test: (i, ctx) => ctx.hidden.has(i.name) }]
		}
	],
	sorts: [
		{ key: "name", label: "Name", dir: "asc", compare: (a, b) => a.name.localeCompare(b.name) },
		{ key: "updated", label: "Updated", dir: "desc", compare: (a, b) => a.updated - b.updated }
	],
	defaultSort: "name"
};

const ctx: Ctx = { hidden: new Set(["b"]) };
const make = (name: string, extra: Partial<Item> = {}): Item => ({
	name,
	tags: [],
	downloads: 0,
	updated: 0,
	...extra
});
const names = (text: string, items: Item[]) =>
	applyQuery(items, parseQuery(text, config), config, ctx).map((i) => i.name);

describe("applyQuery date filters", () => {
	// October has a month edge: before = Sep 30, inside = Oct 15, after = Nov 1
	const items = [
		make("before", { updated: day(9, 30) }),
		make("inside", { updated: day(10, 15) }),
		make("after", { updated: day(11, 1) })
	];

	it("matches ':' inside the period", () => {
		expect(names("updated:2026-10", items)).toEqual(["inside"]);
	});
	it("'>' is on or after the period end", () => {
		expect(names("updated:>2026-10", items)).toEqual(["after"]);
	});
	it("'>=' is on or after the period start", () => {
		expect(names("updated:>=2026-10", items)).toEqual(["after", "inside"]);
	});
	it("'<' is before the period start", () => {
		expect(names("updated:<2026-10", items)).toEqual(["before"]);
	});
	it("'<=' is before the period end", () => {
		expect(names("updated:<=2026-10", items)).toEqual(["before", "inside"]);
	});
});

describe("applyQuery other filters", () => {
	it("filters a number range", () => {
		const items = [5, 50, 500].map((n) => make(`n${n}`, { downloads: n }));
		expect(names("downloads:>10 downloads:<100", items)).toEqual(["n50"]);
		expect(names("downloads:50", items)).toEqual(["n50"]);
	});

	it("matches text as a case-insensitive substring", () => {
		const items = [make("a", { author: "WhiteCat" }), make("b", { author: "Other" }), make("c")];
		expect(names("author:white", items)).toEqual(["a"]);
	});

	it("matches array fields", () => {
		const items = [make("a", { tags: ["std", "mania"] }), make("b", { tags: ["taiko"] })];
		expect(names("tag:std", items)).toEqual(["a"]);
	});

	it("matches previous usernames through a text field", () => {
		const items = [make("a", { previous_usernames: ["oldname"] }), make("b")];
		expect(names("player:oldn", items)).toEqual(["a"]);
	});

	it("negation excludes", () => {
		const items = [make("a", { tags: ["std"] }), make("b", { tags: ["taiko"] })];
		expect(names("-tag:std", items)).toEqual(["b"]);
	});

	it("enum uses test with ctx", () => {
		const items = [make("a"), make("b")];
		expect(names("is:hidden", items)).toEqual(["b"]);
		expect(names("-is:hidden", items)).toEqual(["a"]);
	});
});

describe("applyQuery free text and sort", () => {
	it("fuzzy searches config keys", () => {
		const items = [make("a", { previous_usernames: ["oldname"] }), make("zzz")];
		expect(names("oldname", items)).toEqual(["a"]);
	});

	it("sorts with the resolved direction after filtering", () => {
		const items = [make("a", { updated: 1 }), make("b", { updated: 3 }), make("c", { updated: 2 })];
		expect(names("", items)).toEqual(["a", "b", "c"]);
		expect(names("sort:updated", items)).toEqual(["b", "c", "a"]);
		expect(names("sort:updated-asc", items)).toEqual(["a", "c", "b"]);
		expect(names("sort:name-desc", items)).toEqual(["c", "b", "a"]);
	});

	it("does not mutate the input", () => {
		const items = [make("b"), make("a")];
		names("", items);
		expect(items.map((i) => i.name)).toEqual(["b", "a"]);
	});
});
