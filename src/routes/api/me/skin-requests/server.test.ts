import { error } from "@sveltejs/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./+server";
import { DELETE } from "./[id]/+server";

const { mutateAsServer, deleteUploadThingImages } = vi.hoisted(() => ({
	mutateAsServer: vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => null),
	deleteUploadThingImages: vi.fn<(urls: string[]) => Promise<void>>(async () => {})
}));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));
vi.mock("$lib/server/uploadthing", () => ({ deleteUploadThingImages }));

const images = { gameplay_1: "https://u/a", song_select: "https://u/b", mods: "https://u/c" };
const body = { name: "Skin", download_url: "https://drive.google.com/x", images };

const post = (b: unknown, user: { osu_id: number } | null = { osu_id: 7 }) =>
	({
		locals: { user: user ?? undefined },
		request: new Request("http://x", { method: "POST", body: JSON.stringify(b) })
	}) as never;

describe("POST /api/me/skin-requests", () => {
	beforeEach(() => {
		mutateAsServer.mockReset();
		deleteUploadThingImages.mockClear();
	});

	it("401s without a session", async () => {
		await expect(POST(post(body, null))).rejects.toMatchObject({ status: 401 });
	});

	it("400s when a required slot is missing", async () => {
		const bad = { ...body, images: { gameplay_1: "https://u/a" } };
		await expect(POST(post(bad))).rejects.toMatchObject({
			status: 400,
			body: { message: expect.stringContaining("song_select") }
		});
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it.each([
		["name", { name: "x".repeat(101) }],
		["author", { author: "x".repeat(101) }],
		["download_url", { download_url: `https://x.test/${"x".repeat(2048)}` }]
	])("400s for a too-long %s", async (field, patch) => {
		await expect(POST(post({ ...body, ...patch }))).rejects.toMatchObject({
			status: 400,
			body: { message: expect.stringContaining(field) }
		});
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("returns the id and sends the session's osu! id, not the body's", async () => {
		mutateAsServer.mockResolvedValue("req1");
		const res = await POST(post({ ...body, actor_osu_id: 999 }));
		expect(res.status).toBe(201);
		expect(await res.json()).toEqual({ id: "req1" });
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			...body,
			actor_osu_id: 7
		});
		expect(deleteUploadThingImages).not.toHaveBeenCalled();
	});

	it("deletes only what discardUploads returns and keeps the status when the mutation fails", async () => {
		mutateAsServer.mockImplementation(async (_fn, args) => {
			if (args && "urls" in (args as object)) return ["https://u/a"];
			return error(409, "too many");
		});
		await expect(POST(post(body))).rejects.toMatchObject({ status: 409 });
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			actor_osu_id: 7,
			urls: ["https://u/a", "https://u/b", "https://u/c"]
		});
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://u/a"]);
	});

	it("still rethrows the original error when the cleanup fails", async () => {
		mutateAsServer.mockImplementation(async (_fn, args) => {
			if (args && "urls" in (args as object)) throw new Error("boom");
			return error(409, "too many");
		});
		await expect(POST(post(body))).rejects.toMatchObject({ status: 409 });
		expect(deleteUploadThingImages).not.toHaveBeenCalled();
	});
});

describe("DELETE /api/me/skin-requests/[id]", () => {
	beforeEach(() => {
		mutateAsServer.mockReset();
		deleteUploadThingImages.mockClear();
	});

	const del = (user?: { osu_id: number }) => ({ locals: { user }, params: { id: "r1" } }) as never;

	it("401s without a session", async () => {
		await expect(DELETE(del())).rejects.toMatchObject({ status: 401 });
	});

	it("cancels and deletes the returned images", async () => {
		mutateAsServer.mockResolvedValue(["https://u/a"]);
		const res = await DELETE(del({ osu_id: 7 }));
		expect(res.status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			id: "r1",
			actor_osu_id: 7
		});
		expect(deleteUploadThingImages).toHaveBeenCalledWith(["https://u/a"]);
	});
});
