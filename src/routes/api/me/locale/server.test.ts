import { beforeEach, describe, expect, it, vi } from "vitest";
import { PUT } from "./+server";

const { mutateAsServer } = vi.hoisted(() => ({ mutateAsServer: vi.fn(async () => null) }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));

const event = (body: unknown, user?: { osu_id: number }) => {
	const set = vi.fn();
	return {
		set,
		event: {
			locals: { user },
			cookies: { set },
			request: new Request("http://x", { method: "PUT", body: JSON.stringify(body) })
		} as never
	};
};

describe("PUT /api/me/locale", () => {
	beforeEach(() => mutateAsServer.mockClear());

	it("sets the lang cookie and skips Convex when logged out", async () => {
		const { event: e, set } = event({ locale: "pt" });
		const res = await PUT(e);
		expect(res.status).toBe(204);
		expect(set).toHaveBeenCalledWith("lang", "pt", expect.objectContaining({ path: "/" }));
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("rejects a locale that is not en or pt", async () => {
		const { event: e, set } = event({ locale: "fr" });
		await expect(PUT(e)).rejects.toMatchObject({ status: 400 });
		expect(set).not.toHaveBeenCalled();
	});

	it("saves it on the account with the session's id, not the body's", async () => {
		const { event: e } = event({ locale: "en", actor_osu_id: 999 }, { osu_id: 7 });
		await PUT(e);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			locale: "en",
			actor_osu_id: 7
		});
	});
});
