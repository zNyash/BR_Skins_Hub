import { afterEach, describe, expect, it, vi } from "vitest";
import type { Doc } from "$convex/_generated/dataModel";
import type { Device, SkinWithPlayers } from "$lib/types";
import { DEVICE_LIST } from "$lib/hooks/list-query.svelte";
import { DASHBOARD_PLAYER_LIST, DASHBOARD_SKIN_LIST } from "./lists";
import {
	DEVICE_IMAGE_CHIPS,
	DEVICE_TYPE_CHIPS,
	PLAYER_CHIPS,
	SKIN_CHIPS,
	countMatches
} from "./chips";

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
