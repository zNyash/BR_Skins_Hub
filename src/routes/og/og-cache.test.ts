import { beforeEach, describe, expect, it, vi } from "vitest";
import { getFunctionName } from "convex/server";
import { GET as playerImage } from "./player/[osuId].png/+server";
import { GET as skinImage } from "./skin/[skinId].png/+server";

const { cachedQuery, query } = vi.hoisted(() => ({ cachedQuery: vi.fn(), query: vi.fn() }));
vi.mock("$lib/server/cache", () => ({ cachedQuery }));
vi.mock("$lib/server/convex", () => ({ convex: { query } }));
vi.mock("$lib/server/og/fetch-image", () => ({ fetchImage: async () => null }));
vi.mock("$lib/server/og/render", () => ({
	h: () => ({}),
	renderPng: async () => new Uint8Array(),
	pngResponse: () => new Response()
}));

/** What the cache was asked for: the query's name, its arguments and how long to keep it. */
const asked = () => {
	const [fn, args, seconds] = cachedQuery.mock.calls[0] ?? [];
	return fn && [getFunctionName(fn), args, seconds];
};

describe("share images", () => {
	beforeEach(() => {
		cachedQuery.mockReset();
		query.mockReset().mockResolvedValue(null);
	});

	it("the player image reads through the site's cache", async () => {
		cachedQuery.mockResolvedValue({ osu_id: 7, name: "me", skins: [] });
		await playerImage({ params: { osuId: "7" } } as never).catch(() => {});
		expect(asked()).toEqual(["players:get", { osu_id: 7 }, 300]);
	});

	it("the skin image reads through the site's cache", async () => {
		cachedQuery.mockResolvedValue({ _id: "s1", name: "skin", preview_images: [] });
		await skinImage({ params: { skinId: "s1" } } as never).catch(() => {});
		expect(asked()).toEqual(["skins:get", { id: "s1" }, 300]);
	});

	it("an unknown player has no image", async () => {
		cachedQuery.mockResolvedValue(null);
		await expect(playerImage({ params: { osuId: "7" } } as never)).rejects.toMatchObject({
			status: 404
		});
	});
});
