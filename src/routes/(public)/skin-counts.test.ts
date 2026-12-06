import { describe, expect, it } from "vitest";
import { skinCounts } from "./skin-counts";

describe("skinCounts", () => {
	it("counts each player's shown skins, leaving hidden ones out", () => {
		const counts = skinCounts([
			{
				players: [
					{ osu_id: 1, hidden: false },
					{ osu_id: 2, hidden: false }
				]
			},
			{
				players: [
					{ osu_id: 1, hidden: false },
					{ osu_id: 2, hidden: true }
				]
			},
			{ players: [] }
		]);
		expect(counts.get(1)).toBe(2);
		expect(counts.get(2)).toBe(1);
		expect(counts.get(3)).toBeUndefined();
	});
});
