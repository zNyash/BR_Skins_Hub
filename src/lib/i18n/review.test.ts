import { describe, expect, it } from "vitest";
import { en, pt } from "./dict";
import { buildLines, searchLines, type FixRow } from "./review";

const key = "errors.not_found";
const row = (over: Partial<FixRow> = {}): FixRow => ({
	key,
	locale: "pt",
	text: "Sumiu",
	base_en: en[key].text,
	base_pt: pt[key] ?? "",
	updated_by: 1,
	updated_at: 1,
	history: [],
	...over
});

describe("buildLines", () => {
	const line = (rows: FixRow[]) => buildLines(rows).find((l) => l.key === key)!;

	it("shows a waiting fix over the repo text", () => {
		expect(line([row()])).toMatchObject({ status: "waiting", fixedPt: "Sumiu", by: 1 });
	});

	it("shows a live fix as a plain line that keeps its history", () => {
		const history = [{ text: "Antes", by: 1, at: 0 }];
		const live = line([row({ text: pt[key], history })]);
		expect(live).toMatchObject({ status: "plain", fixedPt: undefined, by: undefined });
		expect(live.history.pt).toEqual(history);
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
