import { afterEach, describe, expect, it, vi } from "vitest";
import { applyQuery } from "./apply";
import { parseQuery } from "./parse";
import type { ListConfig } from "./types";
import type { TKey } from "$lib/i18n/dict";

// Plain words stand in for keys: a missing key reads as itself.
const k = (text: string) => text as TKey;

type Item = {
	name: string;
	author?: string;
	tags: string[];
	downloads: number;
	updated: number;
	players: number;
	previous_usernames?: string[];
};
type Ctx = { hidden: Set<string> };

const day = (m: number, d: number) => new Date(2026, m - 1, d, 12).getTime();

const card = { description: k(""), example: "" };
const config: ListConfig<Item, Ctx> = {
	keys: ["name", "previous_usernames"],
	fields: [
		{ key: "author", kind: "text", get: (i) => i.author, ...card },
		{ key: "tag", kind: "text", get: (i) => i.tags, ...card },
		{
			key: "player",
			kind: "text",
			get: (i) => [i.name, ...(i.previous_usernames ?? [])],
			...card
		},
		{ key: "downloads", kind: "number", get: (i) => i.downloads, ...card },
		{ key: "updated", kind: "date", get: (i) => i.updated, ...card },
		{
			key: "is",
			kind: "enum",
			values: [{ value: "hidden", label: k("Hidden"), test: (i, ctx) => ctx.hidden.has(i.name) }],
			...card
		},
		{
			key: "has",
			kind: "has",
			things: [
				{
					value: "tags",
					label: k("Tags"),
					test: (i) => i.tags.length > 0,
					kinds: [{ value: "std", label: k("std"), test: (i) => i.tags.includes("std") }]
				},
				{
					value: "players",
					label: k("Players"),
					test: (i) => i.players > 0,
					count: (i) => i.players
				},
				{ value: "secret", label: k("Secret"), test: (i, c) => c.hidden.has(i.name) }
			],
			...card
		}
	],
	sorts: [
		{ key: "name", label: k("Name"), dir: "asc", compare: (a, b) => a.name.localeCompare(b.name) },
		{ key: "updated", label: k("Updated"), dir: "desc", compare: (a, b) => a.updated - b.updated }
	],
	defaultSort: "name"
};

const ctx: Ctx = { hidden: new Set(["b"]) };
const make = (name: string, extra: Partial<Item> = {}): Item => ({
	name,
	tags: [],
	downloads: 0,
	updated: 0,
	players: 0,
	...extra
});
const names = (text: string, items: Item[]) =>
	applyQuery(items, parseQuery(text, config), config, ctx).map((i) => i.name);

describe("applyQuery date filters", () => {
	const items = [
		make("before", { updated: day(9, 30) }),
		make("inside", { updated: day(10, 15) }),
		make("after", { updated: day(11, 1) })
	];

	it("matches ':' inside the period", () => {
		expect(names("updated:2026-10", items)).toEqual(["inside"]);
	});
	it("after() is on or after the period end", () => {
		expect(names("updated:after(2026-10)", items)).toEqual(["after"]);
	});
	it("before() is before the period start", () => {
		expect(names("updated:before(2026-10)", items)).toEqual(["before"]);
	});
	it("a day works at the month edge", () => {
		expect(names("updated:before(2026-11-01)", items)).toEqual(["before", "inside"]);
	});
});

describe("applyQuery other filters", () => {
	it("filters a number range", () => {
		const items = [5, 50, 500].map((n) => make(`n${n}`, { downloads: n }));
		expect(names("downloads:over(10) downloads:under(100)", items)).toEqual(["n50"]);
		expect(names("downloads:over(50)", items)).toEqual(["n500"]);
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

	it("has: tests a thing, a kind, and a count", () => {
		const items = [
			make("a", { tags: ["std"], players: 3 }),
			make("b", { tags: ["taiko"], players: 1 }),
			make("c")
		];
		expect(names("has:tags", items)).toEqual(["a", "b"]);
		expect(names("has:tags:std", items)).toEqual(["a"]);
		expect(names("!has:tags", items)).toEqual(["c"]);
		expect(names("has:players(3)", items)).toEqual(["a"]);
		expect(names("has:players(0)", items)).toEqual(["a", "b", "c"]);
		expect(names("-has:players(1)", items)).toEqual(["c"]);
	});

	it("ignores half-typed and old-style filters but keeps the rest", () => {
		const items = [make("a", { tags: ["std"], downloads: 500 }), make("b")];
		expect(names("downloads:over( tag:std", items)).toEqual(["a"]);
		expect(names("downloads:>100 tag:std", items)).toEqual(["a"]);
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

describe("relative dates", () => {
	const DAY = 86_400_000;
	const now = day(12, 16);
	afterEach(() => vi.useRealTimers());
	const items = [
		make("old", { updated: now - 40 * DAY }),
		make("new", { updated: now - 2 * DAY }),
		make("never", { updated: -Infinity })
	];
	const at = (text: string) => {
		vi.useFakeTimers();
		vi.setSystemTime(now);
		return names(text, items);
	};

	it("before(30d) keeps what is older than 30 days, never-set included", () => {
		expect(at("updated:before(30d)")).toEqual(["never", "old"]);
	});

	it("after(30d) and 30d keep the last 30 days", () => {
		expect(at("updated:after(30d)")).toEqual(["new"]);
		expect(at("updated:30d")).toEqual(["new"]);
	});

	it("reads weeks", () => {
		expect(at("updated:after(1w)")).toEqual(["new"]);
	});
});

describe("has: with context", () => {
	it("passes the list context to the thing's test", () => {
		expect(names("has:secret", [make("a"), make("b")])).toEqual(["b"]);
		expect(names("!has:secret", [make("a"), make("b")])).toEqual(["a"]);
	});
});
