import { describe, expect, it } from "vitest";
import { en, pt } from "./dict";
import { buildLines, groupByArea, lineStatus, searchLines, searchRows, unusedRows } from "./review";

const key = "errors.not_found";
const row = (over: Partial<{ base_en: string; base_pt: string }> = {}) => ({
	key,
	locale: "pt" as const,
	text: "Sumiu",
	base_en: en[key].text,
	base_pt: pt[key] ?? "",
	updated_by: 1,
	updated_at: 1,
	history: [],
	...over
});

describe("lineStatus", () => {
	it("is plain with no fix when pt has the line", () => {
		expect(lineStatus(key, undefined)).toBe("plain");
	});

	it("is untranslated when pt lacks the line and nothing fixed it", () => {
		expect(lineStatus(key, undefined, { en, pt: {} })).toBe("untranslated");
	});

	it("is fixed when the fix's bases match the repo", () => {
		expect(lineStatus(key, row())).toBe("fixed");
	});

	it("is out of date when the English or the Portuguese changed since the fix", () => {
		expect(lineStatus(key, row({ base_en: "Old English" }))).toBe("out_of_date");
		expect(lineStatus(key, row({ base_pt: "Antigo" }))).toBe("out_of_date");
	});
});

describe("unusedRows", () => {
	it("returns the fixes whose key is gone from the dictionary", () => {
		const gone = { ...row(), key: "gone.key" };
		expect(unusedRows([row(), gone])).toEqual([gone]);
	});
});

describe("buildLines", () => {
	it("has one line per key, with its area and the fix merged in", () => {
		const lines = buildLines([row()]);
		expect(lines).toHaveLength(Object.keys(en).length);
		const line = lines.find((l) => l.key === key)!;
		expect(line.area).toBe("errors");
		expect(line.fixedPt).toBe("Sumiu");
		expect(line.status).toBe("fixed");
	});
});

describe("searchLines", () => {
	const lines = buildLines([row()]);

	it("finds a line by its key, its fix or its note, ignoring accents and case", () => {
		expect(searchLines(lines, "errors.not_found").map((l) => l.key)).toContain(key);
		expect(searchLines(lines, "SUMIU").map((l) => l.key)).toEqual([key]);
		expect(searchLines(lines, "nao encontrado").map((l) => l.key)).toContain(key);
	});

	it("keeps every line for an empty search", () => {
		expect(searchLines(lines, "  ")).toHaveLength(lines.length);
	});
});

describe("groupByArea", () => {
	it("groups lines by area, in dictionary order", () => {
		const groups = groupByArea(buildLines([]));
		expect(groups.map(([area]) => area)).toEqual([
			...new Set(Object.keys(en).map((k) => k.split(".")[0]))
		]);
		expect(groups.flatMap(([, lines]) => lines)).toHaveLength(Object.keys(en).length);
	});
});

describe("buildLines status", () => {
	it("keeps a line with only an English fix and no repo Portuguese as not translated", () => {
		const saved = pt[key];
		delete pt[key];
		try {
			const enFix = { ...row(), locale: "en" as const, base_pt: "" };
			const line = buildLines([enFix]).find((l) => l.key === key)!;
			expect(line.status).toBe("untranslated");
			expect(line.fixedEn).toBe("Sumiu");
		} finally {
			pt[key] = saved;
		}
	});

	it("flags which fix is out of date", () => {
		const line = buildLines([row({ base_en: "Old" })]).find((l) => l.key === key)!;
		expect(line.outOfDate).toEqual({ pt: true, en: false });
	});
});

describe("searchRows", () => {
	it("filters unused fixes by key or text", () => {
		const rows = [
			{ key: "gone.key", text: "Velho" },
			{ key: "old.thing", text: "Outro" }
		];
		expect(searchRows(rows, "velho")).toEqual([rows[0]]);
		expect(searchRows(rows, "old.")).toEqual([rows[1]]);
		expect(searchRows(rows, "")).toEqual(rows);
	});
});
