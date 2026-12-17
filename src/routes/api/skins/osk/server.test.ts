import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST as start } from "./start/+server";
import { POST as finish } from "./finish/+server";

const { queryAsServer, startUpload, publish } = vi.hoisted(() => ({
	queryAsServer: vi.fn<(...args: unknown[]) => Promise<unknown>>(async () => true),
	startUpload: vi.fn(async () => "https://upload.test/u"),
	publish: vi.fn(async () => "https://drive.test/d")
}));
vi.mock("$lib/server/convex", () => ({ queryAsServer }));
vi.mock("$lib/server/drive", () => ({ getDrive: () => ({ startUpload, publish }) }));

const startBody = { file_name: "s.osk", size: 10, skin_name: "Skin" };
const finishBody = { file_id: "f1" };
const event = (b: unknown, role: string | null) =>
	({
		locals: { user: { osu_id: 5, role, translator: false } },
		url: new URL("http://x"),
		request: new Request("http://x", { method: "POST", body: JSON.stringify(b) })
	}) as never;

beforeEach(() => {
	queryAsServer.mockReset();
	queryAsServer.mockResolvedValue(true);
	startUpload.mockClear();
	publish.mockClear();
});

describe.each([
	["start", start, startBody],
	["finish", finish, finishBody]
] as const)("POST /api/skins/osk/%s", (_name, handler, body) => {
	it("403s for a moderator without a request id", async () => {
		await expect(handler(event(body, "moderator"))).rejects.toMatchObject({ status: 403 });
		expect(startUpload).not.toHaveBeenCalled();
		expect(publish).not.toHaveBeenCalled();
	});

	it("404s for a moderator whose request isn't pending", async () => {
		queryAsServer.mockResolvedValue(false);
		await expect(handler(event({ ...body, request_id: "r1" }, "moderator"))).rejects.toMatchObject({
			status: 404
		});
	});

	it("lets a moderator upload for a pending request", async () => {
		const res = await handler(event({ ...body, request_id: "r1" }, "moderator"));
		expect(res.status).toBe(200);
		expect(queryAsServer).toHaveBeenCalledWith(expect.anything(), {
			actor_osu_id: 5,
			id: "r1"
		});
	});

	it("lets an admin upload without a request id", async () => {
		const res = await handler(event(body, "admin"));
		expect(res.status).toBe(200);
		expect(queryAsServer).not.toHaveBeenCalled();
	});

	it("403s for a player without a role", async () => {
		await expect(handler(event({ ...body, request_id: "r1" }, null))).rejects.toMatchObject({
			status: 403
		});
	});
});
