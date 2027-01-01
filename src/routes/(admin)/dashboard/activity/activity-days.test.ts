import { describe, expect, it } from "vitest";
import { clockTime, groupByDay } from "./activity-days";

// 01:00 UTC on the 31st is still 22:00 on the 30th in Brasília.
const NOW = Date.UTC(2026, 11, 31, 1);
const at = (...date: [number, number, number, number]) => ({ _creationTime: Date.UTC(...date) });
const labels = (lines: { _creationTime: number }[], locale: "en" | "pt" = "en") =>
	groupByDay(lines, NOW, locale).map((d) => `${d.label} ${d.lines.length}`);

describe("groupByDay", () => {
	const lines = [
		at(2026, 11, 31, 0),
		at(2026, 11, 30, 4),
		at(2026, 11, 30, 2),
		at(2026, 11, 27, 15),
		at(2025, 11, 27, 15)
	];

	it("cuts the days in Brasília's time", () => {
		expect(labels(lines)).toEqual([
			"Today 2",
			"Yesterday 1",
			"December 27 1",
			"December 27, 2025 1"
		]);
	});

	it("speaks Portuguese", () => {
		expect(labels(lines, "pt").slice(0, 3)).toEqual(["Hoje 2", "Ontem 1", "27 de dezembro 1"]);
	});

	it("has no days without lines", () => {
		expect(labels([])).toEqual([]);
	});
});

describe("clockTime", () => {
	it("is Brasília's time too", () => {
		expect(clockTime(NOW, "pt")).toBe("22:00");
	});
});
