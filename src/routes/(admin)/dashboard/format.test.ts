import { describe, expect, it } from "vitest";
import type { DashboardPlayer, DashboardSkin } from "$lib/types";
import { recentlyEdited } from "./format";

const player = (over: Omit<Partial<DashboardPlayer>, "_id"> & { _id: string }) =>
	({ _creationTime: 0, name: over._id, osu_id: 1, ...over }) as DashboardPlayer;

const skin = (
	over: Omit<Partial<DashboardSkin>, "_id" | "players"> & {
		_id: string;
		players?: DashboardPlayer[];
	}
): DashboardSkin =>
	({
		_creationTime: 0,
		name: over._id,
		sources: [{ url: "" }],
		download_count: 0,
		preview_images: [],
		players: [],
		...over
	}) as unknown as DashboardSkin;

describe("recentlyEdited", () => {
	it("mixes kinds newest first, undated last, capped at n", () => {
		const p1 = player({ _id: "p1", updated_at: 10 });
		const p2 = player({ _id: "p2" });
		const s1 = skin({ _id: "s1", updated_at: 30 });
		const s2 = skin({ _id: "s2", updated_at: 20 });
		const result = recentlyEdited([p1, p2], [s1, s2], 3);
		expect(result.map((r) => r.doc._id)).toEqual(["s1", "s2", "p1"]);
		expect(result[0].kind).toBe("skin");
		expect(result[2].kind).toBe("player");
		expect(recentlyEdited([p1, p2], [s1, s2], 10).at(-1)!.doc._id).toBe("p2");
	});
});
