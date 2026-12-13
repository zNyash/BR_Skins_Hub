import { describe, expect, it, vi } from "vitest";
import { POST } from "./+server";

const { query, mutateAsServer } = vi.hoisted(() => ({
	query: vi.fn(async () => null),
	mutateAsServer: vi.fn(async () => null)
}));
vi.mock("$lib/server/convex", () => ({ convex: { query }, mutateAsServer }));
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
		// Neither the live lookup nor the sync returns a player: it exists, but is deleted.
		await expect(POST(event())).rejects.toMatchObject({ status: 409 });
	});
});
