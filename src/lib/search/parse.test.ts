import { describe, expect, it } from "vitest";
import { dateRange, parseQuery, relativeDate, tokenAt, tokenize } from "./parse";
import type { ListConfig } from "./types";
import type { TKey } from "$lib/i18n/dict";

// Plain words stand in for keys: a missing key reads as itself.
const k = (text: string) => text as TKey;

type Item = { name: string; updated: number };

const card = { description: k(""), example: "" };
const config: ListConfig<Item> = {
	keys: ["name"],
	fields: [
		{ key: "name", kind: "text", get: (i) => i.name, ...card },
		{ key: "updated", kind: "date", get: (i) => i.updated, ...card },
		{ key: "downloads", kind: "number", get: () => 0, ...card },
		{
			key: "is",
			kind: "enum",
			values: [{ value: "no-skins", label: k("No skins"), test: () => true }],
			...card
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
						{ value: "mouse", label: k("Mouse"), test: () => true },
						{ value: "keyboard", label: k("Keyboard"), test: () => true }
					]
				},
				{ value: "players", label: k("Players"), test: () => true, count: () => 0 }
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

describe("tokenize", () => {
	it("splits text and pairs with positions", () => {
		expect(tokenize("whitecat sort:downloads")).toEqual([
			{ kind: "text", start: 0, end: 8, value: "whitecat" },
			{
				kind: "pair",
				start: 9,
				end: 23,
				negated: false,
				key: "sort",
				rest: "downloads",
				segments: ["downloads"],
				arg: undefined
			}
		]);
	});

	it("reads chains and parenthesised values", () => {
		expect(tokenize("!has:setup:mouse")[0]).toMatchObject({
			kind: "pair",
			negated: true,
			key: "has",
			segments: ["setup", "mouse"],
			arg: undefined
		});
		expect(tokenize("downloads:over(100)")[0]).toMatchObject({ segments: ["over"], arg: "100" });
		expect(tokenize("downloads:over(10")[0]).toMatchObject({ segments: ["over"], arg: "10" });
		expect(tokenize("downloads:over()")[0]).toMatchObject({ segments: ["over"], arg: "" });
	});

	it("keeps quoted values whole", () => {
		expect(tokenize('tag:"a:b (c)"')[0]).toMatchObject({
			rest: "a:b (c)",
			segments: [],
			arg: undefined
		});
	});

	it("handles quotes", () => {
		expect(tokenize('"white cat" author:"a b"')).toMatchObject([
			{ kind: "text", value: "white cat" },
			{ kind: "pair", key: "author", rest: "a b" }
		]);
		expect(tokenize('"white cat')).toMatchObject([{ kind: "text", value: "white cat" }]);
	});

	it("handles negation and empty values", () => {
		expect(tokenize("-is:no-skins")[0]).toMatchObject({ kind: "pair", negated: true });
		expect(tokenize("-foo")).toMatchObject([{ kind: "text", value: "-foo" }]);
		expect(tokenize("sort:")[0]).toMatchObject({ kind: "pair", key: "sort", rest: "" });
	});
});

describe("parseQuery", () => {
	it("keeps unknown keys as text", () => {
		const r = parseQuery("foo:bar", config);
		expect(r.text).toContain("foo:bar");
		expect(r.tokens[0].status).toBe("text");
	});

	it("marks invalid values and drops them", () => {
		const r = parseQuery("is:bogus", config);
		expect(r.filters).toEqual([]);
		expect(r.tokens[0].status).toBe("invalid");
		expect(r.text).toBe("");
		expect(parseQuery("updated:2026-13", config).tokens[0].status).toBe("invalid");
	});

	it("builds filters and is case-insensitive", () => {
		const r = parseQuery("IS:No-Skins -downloads:OVER(10)", config);
		expect(r.filters).toHaveLength(2);
		expect(r.filters[0]).toMatchObject({ op: "eq", value: "no-skins", negated: false });
		expect(r.filters[1]).toMatchObject({ op: "over", value: "10", negated: true });
		expect(r.tokens.map((t) => t.status)).toEqual(["filter", "filter"]);
	});

	it("parses date and number words", () => {
		const r = parseQuery("updated:before(2024-02-01) downloads:under(5) updated:2024-10", config);
		expect(r.filters.map((f) => [f.field.key, f.op, f.value])).toEqual([
			["updated", "before", "2024-02-01"],
			["downloads", "under", "5"],
			["updated", "eq", "2024-10"]
		]);
		expect(parseQuery("updated:after(2026-13)", config).tokens[0].status).toBe("invalid");
		expect(parseQuery("updated:over(5)", config).tokens[0].status).toBe("invalid");
	});

	it("marks old operators invalid and keeps the rest", () => {
		const r = parseQuery("downloads:>100 name:anime updated:<2026", config);
		expect(r.tokens.map((t) => t.status)).toEqual(["invalid", "filter", "invalid"]);
		expect(r.filters).toHaveLength(1);
	});

	it("treats empty parentheses as pending", () => {
		for (const q of ["downloads:over(", "downloads:over()", "updated:after(", "has:players("]) {
			const r = parseQuery(q, config);
			expect(r.tokens[0].status).toBe("pending");
			expect(r.filters).toHaveLength(0);
		}
	});

	it("parses has with kinds and counts", () => {
		const r = parseQuery("has:setup:mouse -has:players(3) has:setup:fridge has:setup(2)", config);
		expect(r.filters.map((f) => [f.value, f.count, f.negated])).toEqual([
			["setup:mouse", undefined, false],
			["players", 3, true]
		]);
		expect(r.tokens.map((t) => t.status)).toEqual(["filter", "filter", "invalid", "invalid"]);
		expect(parseQuery("has:bogus", config).tokens[0].status).toBe("invalid");
	});

	it("treats has:setup: as half-typed, not wrong, until a kind follows", () => {
		const r = parseQuery("has:setup:", config);
		expect(r.tokens[0].status).toBe("pending");
		expect(r.filters).toHaveLength(0);
	});

	it("negates with ! as well as -", () => {
		expect(parseQuery("!is:no-skins", config).filters[0]).toMatchObject({ negated: true });
	});

	it("resolves sort", () => {
		expect(parseQuery("sort:updated", config).sort).toEqual({ key: "updated", dir: "desc" });
		expect(parseQuery("sort:name-desc", config).sort).toEqual({ key: "name", dir: "desc" });
		expect(parseQuery("sort:name sort:updated", config).sort).toEqual({
			key: "updated",
			dir: "desc"
		});
		expect(parseQuery("", config).sort).toEqual({ key: "name", dir: "asc" });
		const r = parseQuery("sort:popularity", config);
		expect(r.sort).toEqual({ key: "name", dir: "asc" });
		expect(r.tokens[0].status).toBe("invalid");
	});

	it("resolves asc sort suffix and rejects negated sort", () => {
		expect(parseQuery("sort:name-asc", config).sort).toEqual({ key: "name", dir: "asc" });
		expect(parseQuery("sort:updated-asc", config).sort).toEqual({ key: "updated", dir: "asc" });
		const r = parseQuery("-sort:updated", config);
		expect(r.sort).toEqual({ key: "name", dir: "asc" });
		expect(r.tokens[0].status).toBe("invalid");
	});

	it("rejects invalid and non-decimal numbers", () => {
		for (const v of ["abc", "0x10", "1e3", ""]) {
			const r = parseQuery(`downloads:${v}`, config);
			expect(r.filters).toEqual([]);
			expect(r.tokens[0].status).toBe("invalid");
		}
		expect(parseQuery("downloads:-1.5", config).filters).toHaveLength(1);
	});

	it("keeps text values literal, colons and parentheses included", () => {
		expect(parseQuery('name:"a:b (c)"', config).filters[0]).toMatchObject({ value: "a:b (c)" });
	});

	it("joins text tokens", () => {
		expect(parseQuery("white sort:name cat", config).text).toBe("white cat");
	});
});

describe("dateRange", () => {
	it("parses year, month and day", () => {
		expect(dateRange("2026")).toEqual([
			new Date(2026, 0, 1).getTime(),
			new Date(2027, 0, 1).getTime()
		]);
		expect(dateRange("2026-10")).toEqual([
			new Date(2026, 9, 1).getTime(),
			new Date(2026, 10, 1).getTime()
		]);
		expect(dateRange("2026-10-31")).toEqual([
			new Date(2026, 9, 31).getTime(),
			new Date(2026, 10, 1).getTime()
		]);
	});

	it("rejects invalid dates", () => {
		expect(dateRange("2026-02-30")).toBeNull();
		expect(dateRange("x")).toBeNull();
		expect(dateRange("0026")).toBeNull();
	});
});

describe("tokenAt", () => {
	it("finds the value part", () => {
		expect(tokenAt("sort:na", 7)).toMatchObject({ start: 0, end: 7, part: "value", key: "sort" });
	});

	it("finds the arg part inside parentheses", () => {
		expect(tokenAt("downloads:over(1", 16)).toMatchObject({ part: "arg", key: "downloads" });
		expect(tokenAt("downloads:over(", 15)).toMatchObject({ part: "arg", key: "downloads" });
		expect(tokenAt("!has:", 5)).toMatchObject({ part: "value", key: "has" });
	});

	it("returns an empty token after whitespace", () => {
		expect(tokenAt("abc ", 4)).toMatchObject({ start: 4, end: 4, raw: "" });
	});

	it("finds the token around a mid-token caret", () => {
		expect(tokenAt("whitecat upd", 10)).toMatchObject({
			start: 9,
			end: 12,
			raw: "upd",
			part: "key"
		});
	});
});

describe("relativeDate", () => {
	const now = 1_000_000_000_000;
	const DAY = 86_400_000;
	it("counts days and weeks back from now", () => {
		expect(relativeDate("30d", now)).toBe(now - 30 * DAY);
		expect(relativeDate("2W", now)).toBe(now - 14 * DAY);
	});
	it("rejects zero, other units and absolute dates", () => {
		expect(relativeDate("0d", now)).toBeNull();
		expect(relativeDate("30m", now)).toBeNull();
		expect(relativeDate("2026", now)).toBeNull();
	});
	it("makes a date filter valid", () => {
		const r = parseQuery("updated:before(30d)", config);
		expect(r.tokens[0].status).toBe("filter");
		expect(r.filters).toHaveLength(1);
	});
});
