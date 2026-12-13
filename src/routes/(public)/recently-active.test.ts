import { describe, expect, it } from "vitest";
import { recentlyActive } from "./recently-active";

describe("recentlyActive", () => {
	it("keeps players who edited, newest first, up to the count", () => {
		const players = [
			{ name: "a", edited_at: 1 },
			{ name: "b" },
			{ name: "c", edited_at: 3 },
			{ name: "d", edited_at: 2 }
		];
		expect(recentlyActive(players, 2).map((p) => p.name)).toEqual(["c", "d"]);
		expect(recentlyActive(players).map((p) => p.name)).toEqual(["c", "d", "a"]);
	});
});
