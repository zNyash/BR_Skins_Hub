import { beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as endAll, GET } from "./+server";
import { DELETE as endOne } from "./[id]/+server";

const { queryAsServer, mutateAsServer } = vi.hoisted(() => ({
	queryAsServer: vi.fn(),
	mutateAsServer: vi.fn(async () => null)
}));
vi.mock("$lib/server/convex", () => ({ queryAsServer, mutateAsServer }));

function event(user?: { osu_id: number; session_id: string | null }, id?: string) {
	const remove = vi.fn();
	const fake = { locals: { user, dict: {} }, params: { id }, cookies: { delete: remove } };
	return { event: fake as never, remove };
}
const ME = { osu_id: 7, session_id: "here" };
const deleted = ["__Host-session", expect.objectContaining({ secure: true })] as const;

beforeEach(() => {
	queryAsServer.mockReset().mockResolvedValue([{ id: "here" }, { id: "there" }]);
	mutateAsServer.mockClear();
});

describe("/api/me/sessions", () => {
	it("needs a session", async () => {
		await expect(GET(event().event)).rejects.toMatchObject({ status: 401 });
		await expect(endAll(event().event)).rejects.toMatchObject({ status: 401 });
		await expect(endOne(event(undefined, "there").event)).rejects.toMatchObject({ status: 401 });
		expect(mutateAsServer).not.toHaveBeenCalled();
	});

	it("lists your own sessions, marking this one", async () => {
		const response = await GET(event(ME).event);
		expect(await response.json()).toEqual([
			{ id: "here", current: true },
			{ id: "there", current: false }
		]);
		expect(queryAsServer).toHaveBeenCalledWith(expect.anything(), { actor_osu_id: 7 });
	});

	it("marks none in dev, which has no session", async () => {
		const response = await GET(event({ osu_id: 7, session_id: null }).event);
		expect((await response.json()).map((s: { current: boolean }) => s.current)).toEqual([
			false,
			false
		]);
	});

	it("ends another session and keeps this one's cookie", async () => {
		const { event: request, remove } = event(ME, "there");
		expect((await endOne(request)).status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), {
			actor_osu_id: 7,
			id: "there"
		});
		expect(remove).not.toHaveBeenCalled();
	});

	it("deletes the cookie when you end this session", async () => {
		const { event: request, remove } = event(ME, "here");
		expect((await endOne(request)).status).toBe(204);
		expect(remove).toHaveBeenCalledWith(...deleted);
	});

	it("ends all of yours, this one too", async () => {
		const { event: request, remove } = event(ME);
		expect((await endAll(request)).status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), { actor_osu_id: 7 });
		expect(remove).toHaveBeenCalledWith(...deleted);
	});
});
