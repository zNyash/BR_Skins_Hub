import { beforeEach, describe, expect, it, vi } from "vitest";
import { ogPalette } from "$lib/theme-color";
import { siteCard } from "$lib/server/og/site-card";
import { GET } from "./+server";

const { query, fetchImage, renderPng } = vi.hoisted(() => ({
	query: vi.fn(),
	fetchImage: vi.fn(),
	renderPng: vi.fn(async () => new Uint8Array([1]))
}));

vi.mock("$lib/server/convex", () => ({ convex: { query } }));
vi.mock("$lib/server/og/fetch-image", () => ({ fetchImage }));
vi.mock("$lib/server/og/render", async (original) => ({
	...(await original<typeof import("$lib/server/og/render")>()),
	renderPng
}));

const get = () => GET({ params: { skinId: "k1" } } as never);
const SHOT = "data:image/png;base64,AA";

beforeEach(() => vi.clearAllMocks());

describe("GET /og/skin/[skinId].png", () => {
	it("404s on an unknown skin", async () => {
		query.mockResolvedValue(null);
		await expect(get()).rejects.toMatchObject({ status: 404 });
	});

	it("draws the first screenshot and caches it for an hour", async () => {
		query.mockResolvedValue({ preview_images: ["a", "b"] });
		fetchImage.mockResolvedValue(SHOT);
		const res = await get();
		expect(fetchImage).toHaveBeenCalledWith("a");
		expect(JSON.stringify(renderPng.mock.calls[0])).toContain(SHOT);
		expect(res.headers.get("content-type")).toBe("image/png");
		expect(res.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=3600");
	});

	it("falls back to the site image without screenshots", async () => {
		query.mockResolvedValue({ preview_images: [] });
		await get();
		expect(renderPng).toHaveBeenCalledWith(siteCard(ogPalette(null)));
	});

	it("falls back to the site image when the screenshot won't load", async () => {
		query.mockResolvedValue({ preview_images: ["a"] });
		fetchImage.mockResolvedValue(null);
		const res = await get();
		expect(renderPng).toHaveBeenCalledWith(siteCard(ogPalette(null)));
		expect(res.headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
	});
});
