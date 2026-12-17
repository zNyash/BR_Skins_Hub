import { error } from "@sveltejs/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as approve } from "./[id]/approve/+server";
import { POST as decline } from "./[id]/decline/+server";

const { mutateAsServer, queryAsServer, deleteUploadThingImages, trashDriveFile } = vi.hoisted(
	() => ({
		mutateAsServer: vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => null),
		queryAsServer: vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => ["link"]),
		deleteUploadThingImages: vi.fn<(urls: string[]) => Promise<void>>(async () => {}),
		trashDriveFile: vi.fn<(...args: unknown[]) => Promise<void>>(async () => {})
	})
);
vi.mock("$lib/server/convex", () => ({ mutateAsServer, queryAsServer }));
vi.mock("$lib/server/uploadthing", () => ({ deleteUploadThingImages }));
vi.mock("$lib/server/drive", async (importOriginal) => ({
	...(await importOriginal<typeof import("$lib/server/drive")>()),
	trashDriveFile
}));

const approveBody = {
	name: "Skin",
	download_url: "https://drive.google.com/x",
	preview_images: ["https://u/a"]
};
const event = (b: unknown, role: string | null = "moderator") =>
	({
		locals: { user: { osu_id: 5, role, translator: false } },
		params: { id: "r1" },
		request: new Request("http://x", { method: "POST", body: JSON.stringify(b) })
	}) as never;

beforeEach(() => {
	mutateAsServer.mockReset();
	deleteUploadThingImages.mockClear();
	trashDriveFile.mockClear();
});

describe("POST /api/skin-requests/[id]/approve", () => {
	it("403s for a player without a role", async () => {
		await expect(approve(event(approveBody, null))).rejects.toMatchObject({ status: 403 });
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("trashes the uploaded .osk and keeps the status when the mutation fails", async () => {
		mutateAsServer.mockImplementation(async () => error(404, "gone"));
		await expect(approve(event(approveBody))).rejects.toMatchObject({ status: 404 });
		expect(trashDriveFile).toHaveBeenCalledWith(approveBody.download_url, ["link"]);
	});

	it("rethrows the original error when the cleanup itself fails", async () => {
		mutateAsServer.mockImplementation(async () => error(404, "gone"));
		queryAsServer.mockRejectedValueOnce(new Error("convex down"));
		await expect(approve(event(approveBody))).rejects.toMatchObject({ status: 404 });
	});

	it("deletes the unused images and returns the skin id", async () => {
		mutateAsServer.mockResolvedValue({ skin_id: "s1", unused_images: ["https://u/z"] });
		const res = await approve(event({ ...approveBody, actor_osu_id: 999 }));
		expect(res.status).toBe(201);
		expect(await res.json()).toEqual({ skin_id: "s1" });
		const { download_url, ...rest } = approveBody;
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			...rest,
			sources: [{ url: download_url }],
			id: "r1",
			actor_osu_id: 5
		});
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://u/z"]);
		expect(trashDriveFile).not.toHaveBeenCalled();
	});
});

describe("POST /api/skin-requests/[id]/decline", () => {
	it("403s for a player without a role", async () => {
		await expect(decline(event({}, null))).rejects.toMatchObject({ status: 403 });
	});

	it("400s naming reason when it is over 300 characters", async () => {
		await expect(decline(event({ reason: "a".repeat(301) }))).rejects.toMatchObject({
			status: 400,
			body: { message: expect.stringContaining("reason") }
		});
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("declines and deletes the returned images", async () => {
		mutateAsServer.mockResolvedValue(["https://u/a"]);
		const res = await decline(event({ reason: "no" }));
		expect(res.status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			reason: "no",
			id: "r1",
			actor_osu_id: 5
		});
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://u/a"]);
	});
});
