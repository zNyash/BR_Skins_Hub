import { describe, expect, it } from "vitest";
import { normalizeTags } from "./tags";

describe("normalizeTags", () => {
	it("drops empty and whitespace-only tags", () => {
		expect(normalizeTags(["", "   ", "ok"])).toEqual(["ok"]);
	});

	it("removes duplicates after normalizing, keeping the first position", () => {
		expect(normalizeTags(["b", "Anime", "a", "anime ", "B"])).toEqual(["b", "anime", "a"]);
	});
});
