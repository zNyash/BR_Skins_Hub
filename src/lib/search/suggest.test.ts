import { describe, expect, it } from "vitest";
import { suggest } from "./suggest";
import type { ListConfig } from "./types";

type Item = { name: string; tags: string[] };

const base: ListConfig<Item> = {
	keys: ["name"],
	fields: [
		{ key: "updated", kind: "date", get: () => 0 },
		{ key: "downloads", kind: "number", get: () => 0 },
		{ key: "tag", kind: "text", get: (i) => i.tags },
		{
			key: "is",
			kind: "enum",
			values: [
				{ value: "no-skins", label: "No skins", test: () => true },
				{ value: "hidden", label: "Hidden", test: () => true }
			]
		}
	],
	sorts: [
		{
			key: "name",
			label: "Name",
			dir: "asc",
			words: { asc: "A–Z", desc: "Z–A" },
			compare: (a, b) => a.name.localeCompare(b.name)
		},
		{ key: "updated", label: "Updated", dir: "desc", compare: () => 0 }
	],
	defaultSort: "name"
};
const items: Item[] = [
	{ name: "alpha", tags: ["std", "mania"] },
	{ name: "alpine", tags: ["standard"] },
	{ name: "beta", tags: ["taiko"] }
];
const inserts = (r: { filters: { kind: string; insert?: string }[] }) =>
	r.filters.map((f) => f.insert);

describe("suggest filters", () => {
	it("suggests keys by prefix", () => {
		expect(inserts(suggest("upd", 3, base, items, undefined))).toContain("updated:");
		expect(inserts(suggest("upd", 3, base, items, undefined))).not.toContain("tag:");
	});

	it("suggests sorts with their opposite direction", () => {
		expect(inserts(suggest("sort:", 5, base, items, undefined))).toEqual([
			"sort:name",
			"sort:name-desc",
			"sort:updated",
			"sort:updated-asc"
		]);
	});

	it("captions sorts with direction words and marks the default", () => {
		const labels = suggest("sort:", 5, base, items, undefined).filters.map((f) => f.label);
		expect(labels).toEqual(["A–Z · default", "Z–A", "descending", "ascending"]);
	});

	it("describes keys", () => {
		const r = suggest("", 0, base, items, undefined).filters;
		const label = (insert: string) =>
			r.find((f) => f.kind === "filter" && f.insert === insert)?.label;
		expect(label("sort:")).toBe("change the order");
		expect(label("updated:")).toBe("a date, e.g. updated:>2026-10");
		expect(label("is:")).toBe("no-skins, hidden");
	});

	it("suggests enum values", () => {
		expect(inserts(suggest("is:no", 5, base, items, undefined))).toEqual(["is:no-skins"]);
	});

	it("hints for dates and numbers", () => {
		const r = suggest("updated:", 8, base, items, undefined);
		expect(r.filters).toHaveLength(1);
		expect(r.filters[0]).toMatchObject({
			kind: "hint",
			examples: ["2026-10", ">2026-10-01", "<2026"]
		});
		expect(suggest("downloads:", 10, base, items, undefined).filters[0].kind).toBe("hint");
	});

	it("suggests distinct text values from items", () => {
		expect(inserts(suggest("tag:st", 6, base, items, undefined))).toEqual([
			"tag:std",
			"tag:standard"
		]);
	});

	it("ranks text values exact first, then by prefix, then the rest", () => {
		const tagged: Item[] = [
			{ name: "a", tags: ["neo-anime"] },
			{ name: "b", tags: ["anime-style"] },
			{ name: "c", tags: ["anime"] }
		];
		expect(inserts(suggest("tag:anime", 9, base, tagged, undefined))).toEqual([
			"tag:anime",
			"tag:anime-style",
			"tag:neo-anime"
		]);
	});

	it("keeps the negation prefix", () => {
		expect(inserts(suggest("-is:no", 6, base, items, undefined))).toEqual(["-is:no-skins"]);
	});

	it("suggests nothing for unknown keys", () => {
		expect(suggest("foo:b", 5, base, items, undefined).filters).toEqual([]);
	});
});

describe("suggest items", () => {
	it("is empty without href", () => {
		expect(suggest("alp", 3, base, items, undefined).items).toEqual([]);
	});

	it("returns up to 5 matches with href", () => {
		const config = { ...base, href: (i: Item) => `/${i.name}` };
		const r = suggest("alp", 3, config, items, undefined);
		expect(r.items.map((i) => i.name).sort()).toEqual(["alpha", "alpine"]);
		const many = Array.from({ length: 9 }, (_, n) => ({ name: `alp${n}`, tags: [] }));
		expect(suggest("alp", 3, config, many, undefined).items).toHaveLength(5);
	});
});
