import { describe, expect, it, vi } from "vitest";
import { DELETE } from "./+server";

const { mocks } = vi.hoisted(() => ({
	mocks: {
		// The live list leaves deleted skins out; the server query has every skin's link.
		query: vi.fn(async () => []),
		queryAsServer: vi.fn(async () => ["https://drive.google.com/uc?id=shared"]),
		mutateAsServer: vi.fn(async () => ({
			images: [],
			download_urls: ["https://drive.google.com/uc?id=shared", "https://m.test/b.osk"]
		})),
		trashDriveFile: vi.fn(async () => {})
	}
}));
vi.mock("$lib/server/convex", () => ({
	convex: { query: mocks.query },
	queryAsServer: mocks.queryAsServer,
	mutateAsServer: mocks.mutateAsServer
}));
vi.mock("$lib/server/drive", () => ({ trashDriveFile: mocks.trashDriveFile }));
vi.mock("$lib/server/uploadthing", () => ({ deleteUploadThingImages: async () => {} }));

describe("DELETE /api/deleted/[table]/[id]", () => {
	it("keeps an .osk that another skin, even a deleted one, still links", async () => {
		await DELETE({
			locals: { user: { osu_id: 1, role: "owner" } },
			params: { table: "skins", id: "s1" }
		} as never);
		expect(mocks.trashDriveFile).toHaveBeenCalledWith("https://drive.google.com/uc?id=shared", [
			"https://drive.google.com/uc?id=shared"
		]);
		// Every source goes through the same check; trashDriveFile skips files not on our Drive.
		expect(mocks.trashDriveFile).toHaveBeenCalledWith("https://m.test/b.osk", [
			"https://drive.google.com/uc?id=shared"
		]);
	});
});
