import { describe, expect, it, vi } from "vitest";
import { getFunctionName } from "convex/server";
import { load } from "./+layout.server";

const inbox = { unread: 1, messages: [] };
vi.mock("$lib/server/convex", () => ({
	queryAsServer: async (fn: Parameters<typeof getFunctionName>[0]) =>
		// Someone signed in who has no player page.
		getFunctionName(fn) === "inbox:mine" ? inbox : { username: "visitor" }
}));

const event = () =>
	({
		locals: { user: { osu_id: 5, role: "user" }, locale: "en", dict: {} },
		depends: vi.fn(),
		cookies: { get: () => undefined, delete: vi.fn() }
	}) as never;

describe("root layout load", () => {
	// Anyone signed in can send a report, and its answer arrives in the inbox.
	it("loads the inbox of someone without a player page", async () => {
		await expect(load(event())).resolves.toMatchObject({ inbox });
	});
});
