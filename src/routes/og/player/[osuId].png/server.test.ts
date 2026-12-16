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

	it("draws the image and caches it for an hour", async () => {
		query.mockResolvedValue(player);
		fetchImage.mockResolvedValue("data:image/png;base64,AA");
		const res = await get("1");
		expect(res.headers.get("content-type")).toBe("image/png");
		expect(res.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=3600");
		expect(renderPng).toHaveBeenCalledOnce();
	});

	it("caches a fallback briefly, so a slow host doesn't stick for a day", async () => {
		query.mockResolvedValue(player);
		fetchImage.mockImplementation(async (url: string) =>
			url === "shot" ? null : "data:image/png;base64,AA"
		);
		expect((await get("1")).headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
	});

	it("caches briefly when the avatar didn't load", async () => {
		query.mockResolvedValue(player);
		fetchImage.mockImplementation(async (url: string) =>
			url.includes("ppy.sh") ? null : "data:image/png;base64,AA"
		);
		expect((await get("1")).headers.get("cache-control")).toBe("public, max-age=300, s-maxage=300");
	});

	it("gives all the backgrounds one shared time budget", async () => {
		query.mockResolvedValue({
			...player,
			skins: [
				{ ...player.skins[0], preview_images: ["shot"] },
				{ name: "t", main: false, hidden: false, preview_images: ["two"] }
			]
		});
		let now = 0;
		vi.spyOn(Date, "now").mockImplementation(() => now);
		fetchImage.mockImplementation(async (url: string) => {
			if (url.includes("ppy.sh")) return "data:image/png;base64,AA";
			now += 3000;
			return null;
		});
		await get("1");
		const timeouts = fetchImage.mock.calls
			.filter(([url]) => !String(url).includes("ppy.sh"))
			.map(([, t]) => t);
		expect(timeouts).toEqual([4000, 1000]);
		vi.restoreAllMocks();
	});

	it("moves to the next background when one fails", async () => {
		query.mockResolvedValue(player);
		fetchImage.mockImplementation(async (url: string) =>
			url === "shot" ? null : "data:image/png;base64,AA"
		);
		await get("1");
		expect(fetchImage).toHaveBeenCalledWith("shot", expect.any(Number));
		expect(fetchImage).toHaveBeenCalledWith("cover", expect.any(Number));
	});
});
