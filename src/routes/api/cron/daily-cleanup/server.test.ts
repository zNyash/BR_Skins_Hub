import { beforeEach, describe, expect, it, vi } from "vitest";
import { GET } from "./+server";

const { mutateAsServer, deleteUploadThingImages } = vi.hoisted(() => ({
	mutateAsServer: vi.fn(async (name: string) =>
		name === "purgePages" ? { count: 2, images: ["https://utfs.io/f/a"] } : ["https://utfs.io/f/b"]
	),
	deleteUploadThingImages: vi.fn(async () => {})
}));
vi.mock("$convex/_generated/api", () => ({
	api: {
		deleted: { purgeExpiredSelfDeleted: "purgePages" },
		skinRequests: { purgeUnsentUploads: "purgeUploads" }
	}
}));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));
vi.mock("$lib/server/uploadthing", () => ({ deleteUploadThingImages }));
vi.mock("$env/dynamic/private", () => ({ env: { CRON_SECRET: "cron-secret" } }));

const event = (auth?: string) =>
	({
		request: new Request("http://x", { headers: auth ? { authorization: auth } : {} })
	}) as never;

describe("GET /api/cron/daily-cleanup", () => {
	beforeEach(() => {
		mutateAsServer.mockClear();
		deleteUploadThingImages.mockClear();
	});

	it("turns away anyone without Vercel's secret", async () => {
		expect((await GET(event())).status).toBe(401);
		expect((await GET(event("Bearer wrong"))).status).toBe(401);
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("purges old pages and unsent uploads, and trashes the screenshots of both", async () => {
		const res = await GET(event("Bearer cron-secret"));
		expect(res.status).toBe(200);
		expect(await res.json()).toEqual({ pages: 2, uploads: 1 });
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://utfs.io/f/a"]);
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://utfs.io/f/b"]);
	});
});
