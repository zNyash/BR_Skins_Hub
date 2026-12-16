import { describe, expect, it } from "vitest";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { SkinWithPlayers } from "$lib/types";
import { formatArea, recentlyEdited, syncSummary, timeAgo } from "./format";

const NOW = Date.UTC(2026, 10, 8);
const DAY = 24 * 60 * 60 * 1000;

const player = (over: Omit<Partial<Doc<"players">>, "_id"> & { _id: string }) =>
	({ _creationTime: 0, name: over._id, osu_id: 1, ...over }) as Doc<"players">;

const skin = (
	over: Omit<Partial<SkinWithPlayers>, "_id" | "players"> & {
		_id: string;
		players?: Doc<"players">[];
	}
): SkinWithPlayers =>
	({
		_creationTime: 0,
		name: over._id,
		download_url: "",
		download_count: 0,
		preview_images: [],
		players: [],
		...over
	}) as unknown as SkinWithPlayers;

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

describe("timeAgo", () => {
	it("rounds down to the largest unit", () => {
		expect(timeAgo(NOW - 30 * 1000, NOW)).toBe("just now");
		expect(timeAgo(NOW - 5 * 60 * 1000, NOW)).toBe("5 minutes ago");
		expect(timeAgo(NOW - 3 * 60 * 60 * 1000, NOW)).toBe("3 hours ago");
		expect(timeAgo(NOW - 3 * DAY, NOW)).toBe("3 days ago");
		expect(timeAgo(NOW - 125 * DAY, NOW)).toBe("4 months ago");
		expect(timeAgo(NOW - 800 * DAY, NOW)).toBe("2 years ago");
	});

	it("speaks the visitor's language", () => {
		expect(timeAgo(NOW - 5 * 60 * 1000, NOW, "pt")).toBe("há 5 minutos");
		expect(timeAgo(NOW - 30 * 1000, NOW, "pt", "agora mesmo")).toBe("agora mesmo");
	});
});

describe("device helpers", () => {
	const DAY = 24 * 60 * 60 * 1000;
	const now = 10 * DAY;
	const run = (extra: Partial<Doc<"deviceSync">>): Doc<"deviceSync"> => ({
		_id: "s1" as Id<"deviceSync">,
		_creationTime: 0,
		ran_at: now - 3 * DAY,
		ok: true,
		added: 2,
		updated: 1,
		skipped: [],
		...extra
	});

	it("formats a tablet's full area", () => {
		expect(formatArea({ full_w: 152, full_h: 95 })).toBe("152 × 95 mm");
		expect(formatArea({ full_w: 152 })).toBeNull();
	});

	it("summarizes the last sync", () => {
		expect(syncSummary(run({}), now)).toEqual({
			text: "Synced with OpenTabletDriver 3 days ago · 2 added, 1 updated",
			error: false
		});
		expect(syncSummary(run({ skipped: ["A/x"] }), now)?.text).toBe(
			"Synced with OpenTabletDriver 3 days ago · 2 added, 1 updated · 1 skipped"
		);
		expect(syncSummary(run({ ok: false, error: "GitHub 403 for x" }), now)).toEqual({
			text: "Last sync failed: GitHub 403 for x",
			error: true
		});
		expect(syncSummary(null, now)).toEqual({
			text: "Never synced with OpenTabletDriver",
			error: false
		});
	});
});
