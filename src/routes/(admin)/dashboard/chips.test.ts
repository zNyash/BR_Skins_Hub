import { afterEach, describe, expect, it, vi } from "vitest";
import type { Doc } from "$convex/_generated/dataModel";
import type { DashboardPlayer } from "$lib/types";
import { DASHBOARD_PLAYER_LIST } from "./lists";
import { PLAYER_CHIPS, countMatches } from "./chips";

const NOW = Date.UTC(2026, 10, 8);
const DAY = 24 * 60 * 60 * 1000;

const player = (over: Omit<Partial<DashboardPlayer>, "_id"> & { _id: string }) =>
	({ _creationTime: 0, name: over._id, osu_id: 1, ...over }) as DashboardPlayer;

describe("chips", () => {
	const withSkin = player({ _id: "a", synced_at: NOW });
	const setup = { keyboard: { name: "k" } } as Doc<"players">["setup"];
	const withSetup = player({ _id: "b", setup, synced_at: NOW - 40 * DAY });
	const never = player({ _id: "c" });
	const players = [withSkin, withSetup, never];
	const ctx = { skinCounts: new Map([[withSkin._id, 1]]) };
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

	it("the two setup chips replace each other", () => {
		expect(chip(PLAYER_CHIPS, "no-setup").exclusive).toEqual(["has:setup"]);
		expect(chip(PLAYER_CHIPS, "has-setup").exclusive).toEqual(["!has:setup"]);
	});
});
