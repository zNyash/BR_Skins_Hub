import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, POST } from "./+server";

const { mutateAsServer } = vi.hoisted(() => ({ mutateAsServer: vi.fn(async () => null) }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));

const event = (method: string, body: unknown, user?: { osu_id: number }) =>
	({
		locals: { user },
		request: new Request("http://x", { method, body: JSON.stringify(body) })
	}) as never;

describe.each([
	["POST", POST],
	["DELETE", DELETE]
] as const)("%s /api/me/skins", (method, handler) => {
	beforeEach(() => mutateAsServer.mockClear());

	it("401s without a session", async () => {
		await expect(handler(event(method, { skin_id: "s1" }))).rejects.toMatchObject({
			status: 401
		});
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("400s naming skin_id when it isn't an id", async () => {
		await expect(handler(event(method, { skin_id: 1 }, { osu_id: 7 }))).rejects.toMatchObject({
			status: 400,
			body: { message: expect.stringContaining("skin_id") }
		});
		await expect(handler(event(method, { skin_id: "" }, { osu_id: 7 }))).rejects.toMatchObject({
			status: 400,
			body: { message: expect.stringContaining("skin_id") }
		});
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("sends the session's osu! id, not the body's", async () => {
		const res = await handler(event(method, { skin_id: "s1", actor_osu_id: 999 }, { osu_id: 7 }));
		expect(res.status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			skin_id: "s1",
			actor_osu_id: 7
		});
	});
});
