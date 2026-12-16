import { afterEach, describe, expect, it, vi } from "vitest";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { Device, SkinWithPlayers } from "$lib/types";
import { DEVICE_LIST } from "$lib/hooks/list-query.svelte";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import {
	DASHBOARD_PLAYER_LIST,
	DASHBOARD_SKIN_LIST,
	DEVICE_IMAGE_CHIPS,
	DEVICE_TYPE_CHIPS,
	PLAYER_CHIPS,
	SKIN_CHIPS,
	countMatches,
	formatArea,
	syncSummary,
	isStale,
	parseTab,
	recentlyEdited,
	setupFilled,
	skinCountByPlayer,
	timeAgo
} from "./derive";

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

describe("skinCountByPlayer", () => {
	it("counts skins per player and leaves out players without skins", () => {
		const a = player({ _id: "a" });
		const b = player({ _id: "b" });
		const counts = skinCountByPlayer([
			skin({ _id: "s1", players: [a, b] }),
			skin({ _id: "s2", players: [a] })
		]);
		expect(counts.get("a" as Id<"players">)).toBe(2);
		expect(counts.get("b" as Id<"players">)).toBe(1);
		expect(counts.has("c" as Id<"players">)).toBe(false);
	});
});

describe("setupFilled", () => {
	it("is 0 without a setup", () => {
		expect(setupFilled(player({ _id: "a" }))).toBe(0);
	});

	it("counts the present cards", () => {
		const setup = { keyboard: { name: "k" }, tablet: { name: "t" } } as Doc<"players">["setup"];
		expect(setupFilled(player({ _id: "a", setup }))).toBe(2);
	});
});

describe("isStale", () => {
	it("is true when never synced", () => {
		expect(isStale(player({ _id: "a" }), NOW)).toBe(true);
	});

	it("is false at 29 days and true at 31 days", () => {
		expect(isStale(player({ _id: "a", synced_at: NOW - 29 * DAY }), NOW)).toBe(false);
		expect(isStale(player({ _id: "a", synced_at: NOW - 31 * DAY }), NOW)).toBe(true);
	});
});

describe("chips", () => {
	const withSkin = player({ _id: "a", synced_at: NOW });
	const setup = { keyboard: { name: "k" } } as Doc<"players">["setup"];
	const withSetup = player({ _id: "b", setup, synced_at: NOW - 40 * DAY });
	const never = player({ _id: "c" });
	const players = [withSkin, withSetup, never];
	const ctx = { skinCounts: new Map([[withSkin._id, 1]]), now: NOW };
	const chip = <T extends { id: string }>(list: readonly T[], id: string) =>
		list.find((c) => c.id === id)!;

	afterEach(() => vi.useRealTimers());

	it("player chips match what their tokens search for", () => {
		vi.useFakeTimers();
		vi.setSystemTime(NOW);
		const count = (id: string) =>
			countMatches(players, chip(PLAYER_CHIPS, id).token, DASHBOARD_PLAYER_LIST, ctx);
		expect(count("no-skins")).toBe(2);
		expect(count("not-synced")).toBe(2);
		expect(count("no-setup")).toBe(2);
		expect(count("has-setup")).toBe(1);
	});

	it("player chips write the agreed tokens", () => {
		expect(PLAYER_CHIPS.map((c) => c.token)).toEqual([
			"!has:skins",
			"synced:before(30d)",
			"!has:setup",
			"has:setup"
		]);
		expect(chip(PLAYER_CHIPS, "no-setup").exclusive).toEqual(["has:setup"]);
		expect(chip(PLAYER_CHIPS, "has-setup").exclusive).toEqual(["!has:setup"]);
	});

	it("skin chips", () => {
		const skins = [
			skin({ _id: "s1", players: [withSkin], preview_images: ["x"] }),
			skin({ _id: "s2" })
		];
		expect(SKIN_CHIPS.map((c) => c.token)).toEqual(["!has:players", "!has:images"]);
		for (const c of SKIN_CHIPS) {
			expect(countMatches(skins, c.token, DASHBOARD_SKIN_LIST, undefined)).toBe(1);
		}
	});

	it("device chips", () => {
		const device = (over: Partial<Device>) =>
			({ _id: "d", name: "d", type: "tablet", ...over }) as Device;
		const devices = [device({ image_url: "x" }), device({ type: "mouse" })];
		expect(DEVICE_IMAGE_CHIPS.map((c) => c.token)).toEqual(["has:image", "!has:image"]);
		expect(countMatches(devices, "has:image", DEVICE_LIST, undefined)).toBe(1);
		expect(countMatches(devices, "!has:image", DEVICE_LIST, undefined)).toBe(1);
		const tablet = chip(DEVICE_TYPE_CHIPS, "tablet");
		expect(tablet.token).toBe("type:tablet");
		expect(tablet.exclusive).not.toContain("type:tablet");
		expect(tablet.exclusive).toContain("type:mouse");
	});
});

describe("DASHBOARD_PLAYER_LIST", () => {
	it("no longer knows is:, which reads as text", () => {
		const r = parseQuery("is:no-skins", DASHBOARD_PLAYER_LIST);
		expect(r.filters).toHaveLength(0);
		expect(r.text).toBe("is:no-skins");
		expect(r.sort).toEqual({ key: "updated", dir: "desc" });
	});
});

describe("DASHBOARD_SKIN_LIST", () => {
	const user = player({ _id: "u", name: "Rafis", previous_usernames: ["oldnick"] });
	const s1 = skin({ _id: "s1", players: [user] });
	const s2 = skin({ _id: "s2" });

	it("filters by has: and player: (old usernames too)", () => {
		const q = (text: string) =>
			applyQuery([s1, s2], parseQuery(text, DASHBOARD_SKIN_LIST), DASHBOARD_SKIN_LIST, undefined);
		expect(q("!has:players")).toEqual([s2]);
		expect(q("player:raf")).toEqual([s1]);
		expect(q("player:oldn")).toEqual([s1]);
	});

	it("defaults to updated", () => {
		expect(parseQuery("", DASHBOARD_SKIN_LIST).sort.key).toBe("updated");
	});
});

describe("parseTab", () => {
	it("accepts known tabs and defaults to profile", () => {
		expect(parseTab("links")).toBe("links");
		expect(parseTab("x")).toBe("profile");
		expect(parseTab(null)).toBe("profile");
	});
});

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
