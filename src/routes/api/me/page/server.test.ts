import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE, GET, POST } from "./+server";

const { mutateAsServer, queryAsServer } = vi.hoisted(() => ({
	mutateAsServer: vi.fn(async () => null),
	queryAsServer: vi.fn()
}));
vi.mock("$lib/server/convex", () => ({ mutateAsServer, queryAsServer }));

const removeCookie = vi.fn();
const event = (method: string, body: unknown, user?: { osu_id: number }) =>
	({
		locals: { user, dict: {} },
		cookies: { delete: removeCookie },
		request: new Request("http://x", { method, body: JSON.stringify(body) })
	}) as never;

describe("/api/me/page", () => {
	beforeEach(() => {
		mutateAsServer.mockClear();
		removeCookie.mockClear();
	});

	it("needs a session", async () => {
		await expect(POST(event("POST", { disabled: true }))).rejects.toMatchObject({ status: 401 });
		await expect(DELETE(event("DELETE", { username: "x" }))).rejects.toMatchObject({
			status: 401
		});
	});

	const read = (user?: { osu_id: number }) =>
		GET({ locals: { user, dict: {} } } as never) as Promise<Response>;

	it("reads the session's own page settings", async () => {
		await expect(async () => await read()).rejects.toMatchObject({ status: 401 });

		const settings = { name: "me", links: [] };
		queryAsServer.mockResolvedValueOnce(settings);
		expect(await (await read({ osu_id: 7 })).json()).toEqual(settings);
		expect(queryAsServer).toHaveBeenLastCalledWith(expect.anything(), { actor_osu_id: 7 });

		queryAsServer.mockResolvedValueOnce(null);
		await expect(read({ osu_id: 7 })).rejects.toMatchObject({ status: 404 });
	});

	it("hides or shows the session's own page, whatever the body says", async () => {
		const res = await POST(event("POST", { disabled: true, actor_osu_id: 999 }, { osu_id: 7 }));
		expect(res.status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			disabled: true,
			actor_osu_id: 7
		});
	});

	it("deletes the session's own page with the typed name", async () => {
		const res = await DELETE(event("DELETE", { username: "me", actor_osu_id: 999 }, { osu_id: 7 }));
		expect(res.status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			username: "me",
			actor_osu_id: 7
		});
		expect(removeCookie).toHaveBeenCalledWith(
			"__Host-session",
			expect.objectContaining({ secure: true })
		);
	});
});
