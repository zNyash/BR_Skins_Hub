import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { formatUpdateDate, newestUpdateDate, updates } from "./index";

describe("changelog updates", () => {
	const originalTimeZone = process.env.TZ;

	beforeAll(() => {
		process.env.TZ = "America/Sao_Paulo";
	});

	afterAll(() => {
		if (originalTimeZone === undefined) {
			delete process.env.TZ;
		} else {
			process.env.TZ = originalTimeZone;
		}
	});

	it("reads a date as a calendar day, whatever the time zone", () => {
		expect(formatUpdateDate("2026-12-20", "en")).toBe("December 20, 2026");
		expect(formatUpdateDate("2026-12-20", "pt")).toBe("20 de dezembro de 2026");
	});

	it("lists updates newest first", () => {
		const dates = updates.map((update) => update.date);
		expect(dates).toEqual([...dates].sort().reverse());
		expect(newestUpdateDate).toBe(dates[0]);
	});

	it.each(updates)("has valid data for $date", (update) => {
		expect(new Date(`${update.date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(update.date);
		expect(update.lines.length).toBeGreaterThan(0);

		const localizedText = [
			update.title.en,
			update.title.pt,
			...update.lines.flatMap((line) => [line.text.en, line.text.pt]),
			...(update.under_the_hood ?? []).flatMap((line) => [line.text.en, line.text.pt]),
			...(update.image ? [update.image.alt.en, update.image.alt.pt] : []),
			...update.lines.flatMap((line) =>
				line.link ? [line.link.label.en, line.link.label.pt] : []
			),
			...(update.under_the_hood ?? []).flatMap((line) =>
				line.link ? [line.link.label.en, line.link.label.pt] : []
			)
		];

		expect(localizedText.every((text) => text.trim().length > 0)).toBe(true);

		for (const line of [...update.lines, ...(update.under_the_hood ?? [])]) {
			if (line.link) {
				expect(line.link.href.startsWith("/") || line.link.href.startsWith("https://")).toBe(true);
			}
		}

		if (update.image) {
			expect(update.image.src.startsWith("/changelog-images/")).toBe(true);
			expect(existsSync(resolve("static", update.image.src.slice(1)))).toBe(true);
		}
	});
});
