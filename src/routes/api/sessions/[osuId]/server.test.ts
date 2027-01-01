import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE } from "./+server";

const { mutateAsServer } = vi.hoisted(() => ({ mutateAsServer: vi.fn(async () => null) }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));

const event = (osuId: string, role?: "admin" | "owner") =>
	({
		locals: { user: role && { osu_id: 1, role, translator: false }, dict: {} },
		params: { osuId }
	}) as never;

describe("DELETE /api/sessions/[osuId]", () => {
	beforeEach(() => mutateAsServer.mockClear());

	it("needs the Owner", async () => {
		await expect(DELETE(event("7"))).rejects.toMatchObject({ status: 401 });
		await expect(DELETE(event("7", "admin"))).rejects.toMatchObject({ status: 403 });
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("ends all of that person's sessions", async () => {
		expect((await DELETE(event("7", "owner"))).status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), { osu_id: 7, actor_osu_id: 1 });
	});

	it.each(["abc", "-1"])("is a 400 for the ID %s", async (id) => {
		await expect(DELETE(event(id, "owner"))).rejects.toMatchObject({ status: 400 });
		expect(mutateAsServer).not.toHaveBeenCalled();
	});
});
