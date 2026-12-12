import { beforeEach, describe, expect, it, vi } from "vitest";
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

const get = (osuId: string) => GET({ params: { osuId } } as never);
const player = {
	name: "NYASH",
	osu_id: 1,
	hue: 280,
	cover_url: "cover",
	skins: [{ name: "s", main: true, hidden: false, preview_images: ["shot"] }]
};

beforeEach(() => vi.clearAllMocks());

describe("GET /og/player/[osuId].png", () => {
	it("404s on an id that isn't a number, without asking Convex", async () => {
		await expect(get("abc")).rejects.toMatchObject({ status: 404 });
		expect(query).not.toHaveBeenCalled();
	});

	it("404s on an unknown player", async () => {
		query.mockResolvedValue(null);
		await expect(get("1")).rejects.toMatchObject({ status: 404 });
	});

	it("draws the image and caches it for a day", async () => {
		query.mockResolvedValue(player);
		fetchImage.mockResolvedValue("data:image/png;base64,AA");
		const res = await get("1");
		expect(res.headers.get("content-type")).toBe("image/png");
		expect(res.headers.get("cache-control")).toBe("public, max-age=86400, s-maxage=86400");
		expect(renderPng).toHaveBeenCalledOnce();
	});

	it("moves to the next background when one fails", async () => {
		query.mockResolvedValue(player);
		fetchImage.mockImplementation(async (url: string) =>
			url === "shot" ? null : "data:image/png;base64,AA"
		);
		await get("1");
		expect(fetchImage).toHaveBeenCalledWith("shot");
		expect(fetchImage).toHaveBeenCalledWith("cover");
	});
});
