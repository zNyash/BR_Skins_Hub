import { describe, expect, it, vi } from "vitest";
import { POST } from "./+server";

const { mutateAsServer } = vi.hoisted(() => ({
	mutateAsServer: vi.fn<() => Promise<object | null>>(async () => null)
}));
// The public query gives nothing for a deleted or a hidden player alike.
vi.mock("$lib/server/convex", () => ({ convex: { query: async () => null }, mutateAsServer }));
vi.mock("$lib/server/osu", () => ({
	fetchOsuProfile: async () => ({ username: "x", cover_url: undefined, previous_usernames: [] })
}));

const event = () =>
	({
		locals: { user: { osu_id: 1, role: "admin" } },
		request: new Request("http://x", { method: "POST", body: JSON.stringify({ osu_id: 42 }) })
	}) as never;

describe("POST /api/players", () => {
	it("409s instead of crashing when the osu! id belongs to a deleted player", async () => {
		await expect(POST(event())).rejects.toMatchObject({ status: 409 });
	});

	it.each([
		["new player", { _id: "p", created: true }, 201, true],
		["player who hid their page", { _id: "p" }, 200, false]
	])("answers for a %s", async (_who, player, status, created) => {
		mutateAsServer.mockResolvedValueOnce(player);
		const response = await POST(event());
		expect(response.status).toBe(status);
		expect(await response.json()).toMatchObject({ created });
	});
});
