import { describe, expect, it } from "vitest";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { SkinWithPlayers } from "$lib/types";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import {
	DASHBOARD_PLAYER_LIST,
	DASHBOARD_SKIN_LIST,
	isStale,
	setupFilled,
	skinCountByPlayer
} from "./lists";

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
