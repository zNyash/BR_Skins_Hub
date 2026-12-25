import { describe, expect, it } from "vitest";
import { themeFileName } from "./theme-files";

describe("themeFileName", () => {
	it("turns a username into a safe file name", () => {
		expect(themeFileName("Nyash")).toBe("nyash-theme.json");
		expect(themeFileName("[BR] Some Player_2")).toBe("br-some-player-2-theme.json");
	});

	it("falls back when nothing usable is left", () => {
		expect(themeFileName("")).toBe("my-theme.json");
	});
});
