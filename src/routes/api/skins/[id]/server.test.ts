import { describe, expect, it, vi, beforeEach } from "vitest";
import { PATCH } from "./+server";

const OURS = "https://drive.google.com/uc?export=download&id=ours";
const OTHER = "https://www.mediafire.com/file/x/s.osk/file";

const { mocks } = vi.hoisted(() => ({
	mocks: {
		query: vi.fn(),
		mutateAsServer: vi.fn(async () => "s1"),
		trashDriveFile: vi.fn(async () => {}),
		skinLinks: vi.fn(async () => ["https://still.test"])
	}
}));
vi.mock("$lib/server/convex", () => ({
	convex: { query: mocks.query },
	mutateAsServer: mocks.mutateAsServer
}));
vi.mock("$lib/server/drive", () => ({ trashDriveFile: mocks.trashDriveFile }));
vi.mock("$lib/server/skin-links", () => ({ skinLinks: mocks.skinLinks }));
vi.mock("$lib/server/uploadthing", () => ({ deleteUploadThingImages: async () => {} }));

function patch(sources: { url: string }[]) {
	return PATCH({
		locals: { user: { osu_id: 1, role: "owner" } },
		params: { id: "s1" },
		request: new Request("http://x/api/skins/s1", {
			method: "PATCH",
			body: JSON.stringify({ name: "skin", sources, preview_images: [] })
		})
	} as never);
}

beforeEach(() => {
	vi.clearAllMocks();
	mocks.query.mockResolvedValue({
		_id: "s1",
		preview_images: [],
		sources: [{ url: OURS, size: 5 }, { url: OTHER }]
	});
});

describe("PATCH /api/skins/[id]", () => {
	it("sends the sources to Convex", async () => {
		await patch([{ url: OTHER }]);
		expect(mocks.mutateAsServer).toHaveBeenCalledWith(
			expect.anything(),
			expect.objectContaining({ sources: [{ url: OTHER }] })
		);
	});

	it("trashes a removed link, keeping files other skins still link", async () => {
		await patch([{ url: OTHER }]);
		expect(mocks.trashDriveFile).toHaveBeenCalledTimes(1);
		expect(mocks.trashDriveFile).toHaveBeenCalledWith(OURS, ["https://still.test"]);
	});

	it("trashes nothing when the links only moved", async () => {
		await patch([{ url: OTHER }, { url: OURS }]);
		expect(mocks.trashDriveFile).not.toHaveBeenCalled();
	});

	it("refuses a skin with no link", async () => {
		await expect(patch([])).rejects.toMatchObject({ status: 400 });
	});
});
