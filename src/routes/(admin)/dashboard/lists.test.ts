import { describe, expect, it } from "vitest";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { DashboardPlayer, DashboardSkin } from "$lib/types";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import { DASHBOARD_SKIN_LIST, setupFilled, skinCountByPlayer } from "./lists";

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
	it("counts the present cards", () => {
		const setup = { keyboard: { name: "k" }, tablet: { name: "t" } } as Doc<"players">["setup"];
		expect(setupFilled(player({ _id: "a", setup }))).toBe(2);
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
});
