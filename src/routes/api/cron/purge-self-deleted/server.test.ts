import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./+server";

const { mutateAsServer, deleteUploadThingImages } = vi.hoisted(() => ({
	mutateAsServer: vi.fn(async () => ({ count: 2, images: ["https://utfs.io/f/a"] })),
	deleteUploadThingImages: vi.fn(async () => {})
}));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));
vi.mock("$lib/server/uploadthing", () => ({ deleteUploadThingImages }));
vi.mock("$env/dynamic/private", () => ({ env: { CRON_SECRET: "cron-secret" } }));

const event = (auth?: string) =>
	({
		request: new Request("http://x", { headers: auth ? { authorization: auth } : {} })
	}) as never;

describe("GET /api/cron/purge-self-deleted", () => {
	beforeEach(() => {
		mutateAsServer.mockClear();
		deleteUploadThingImages.mockClear();
	});

	it("turns away anyone without Vercel's secret", async () => {
		expect((await GET(event())).status).toBe(401);
		expect((await GET(event("Bearer wrong"))).status).toBe(401);
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("purges and trashes the screenshots", async () => {
		const res = await GET(event("Bearer cron-secret"));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ count: 2 });
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://utfs.io/f/a"]);
	});
});
