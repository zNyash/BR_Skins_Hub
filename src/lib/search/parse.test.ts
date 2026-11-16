import { describe, expect, it } from "vitest";
import { dateRange, parseQuery, tokenAt, tokenize } from "./parse";
import type { ListConfig } from "./types";

type Item = { name: string; updated: number };

const config: ListConfig<Item> = {
	keys: ["name"],
	fields: [
		{ key: "name", kind: "text", get: (i) => i.name },
		{ key: "updated", kind: "date", get: (i) => i.updated },
		{ key: "downloads", kind: "number", get: () => 0 },
		{
			key: "is",
			kind: "enum",
			values: [{ value: "no-skins", label: "No skins", test: () => true }]
		}
	],
	sorts: [
		{ key: "name", label: "Name", dir: "asc", compare: (a, b) => a.name.localeCompare(b.name) },
		{ key: "updated", label: "Updated", dir: "desc", compare: (a, b) => a.updated - b.updated }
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
				op: ":",
				value: "downloads"
			}
		]);
	});

	it("reads operators", () => {
		const [a] = tokenize("downloads:>=10");
		const [b] = tokenize("updated:<2026-10");
		expect(a).toMatchObject({ op: ">=", value: "10" });
		expect(b).toMatchObject({ op: "<", value: "2026-10" });
	});

	it("handles quotes", () => {
		expect(tokenize('"white cat" author:"a b"')).toMatchObject([
			{ kind: "text", value: "white cat" },
			{ kind: "pair", key: "author", value: "a b" }
		]);
		expect(tokenize('"white cat')).toMatchObject([{ kind: "text", value: "white cat" }]);
	});

	it("handles negation and empty values", () => {
		expect(tokenize("-is:no-skins")[0]).toMatchObject({ kind: "pair", negated: true });
		expect(tokenize("-foo")).toMatchObject([{ kind: "text", value: "-foo" }]);
		expect(tokenize("sort:")[0]).toMatchObject({ kind: "pair", key: "sort", value: "" });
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
		const r = parseQuery("IS:No-Skins -downloads:>=10", config);
		expect(r.filters).toHaveLength(2);
		expect(r.filters[0]).toMatchObject({ op: ":", value: "no-skins", negated: false });
		expect(r.filters[1]).toMatchObject({ op: ">=", value: "10", negated: true });
		expect(r.tokens.map((t) => t.status)).toEqual(["filter", "filter"]);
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

	it("rejects comparison ops on enum and text fields", () => {
		expect(parseQuery("is:>no-skins", config).tokens[0].status).toBe("invalid");
		expect(parseQuery("name:>foo", config).tokens[0].status).toBe("invalid");
		expect(parseQuery("name:>foo", config).filters).toEqual([]);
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
