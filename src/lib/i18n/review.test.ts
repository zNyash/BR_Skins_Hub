import { describe, expect, it } from "vitest";
import { en, pt } from "./dict";
import { buildLines, lineStatus, searchLines } from "./review";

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
	it("is fixed when the fix's bases match the repo", () => {
		expect(lineStatus(key, row())).toBe("fixed");
	});

	it("is out of date when the English or the Portuguese changed since the fix", () => {
		expect(lineStatus(key, row({ base_en: "Old English" }))).toBe("out_of_date");
		expect(lineStatus(key, row({ base_pt: "Antigo" }))).toBe("out_of_date");
	});
});

describe("searchLines", () => {
	const lines = buildLines([row()]);

	it("finds a line by its key, its fix or its note, ignoring accents and case", () => {
		expect(searchLines(lines, "errors.not_found").map((l) => l.key)).toContain(key);
		expect(searchLines(lines, "SUMIU").map((l) => l.key)).toEqual([key]);
		expect(searchLines(lines, "nao encontrado").map((l) => l.key)).toContain(key);
	});
});
