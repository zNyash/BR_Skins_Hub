import { beforeEach, describe, expect, it, vi } from "vitest";

const session = vi.hoisted(() => ({ sessionTokenFrom: vi.fn(), viewerArgs: vi.fn() }));
const convex = vi.hoisted(() => ({ queryAsServer: vi.fn() }));
vi.mock("./auth", () => session);
vi.mock("./convex", () => convex);
vi.mock("$convex/_generated/api", () => ({
	api: { auth: { getUser: "getUser" }, roles: { viewer: "viewer" } }
}));

import { allowProfile, getUploadThingKey } from "./uploadthing";

describe("allowProfile", () => {
	const req = new Request("http://localhost/api/uploadthing");
	/** What Convex answers: who the session belongs to, and their page. */
	const answer = (viewer: { osu_id: number } | null, player_id: string | null) =>
		convex.queryAsServer.mockImplementation(async (name: string) =>
			name === "viewer" ? viewer : { osu_id: 7, player_id }
		);
	beforeEach(() => {
		session.viewerArgs.mockReset().mockResolvedValue({ session_id: "s1" });
		convex.queryAsServer.mockReset();
	});

	it("passes for a live session with a player page", async () => {
		answer({ osu_id: 7 }, "p1");
		await expect(allowProfile({ req })).resolves.toEqual({ osu_id: 7 });
		expect(convex.queryAsServer).toHaveBeenCalledWith("viewer", { session_id: "s1" });
		expect(convex.queryAsServer).toHaveBeenCalledWith("getUser", { osu_id: 7 });
	});

	it("refuses an ended session", async () => {
		answer(null, "p1");
		await expect(allowProfile({ req })).rejects.toThrow("You don't have access");
	});

	it("refuses a visitor without a session", async () => {
		session.viewerArgs.mockResolvedValue(null);
		await expect(allowProfile({ req })).rejects.toThrow("You don't have access");
		expect(convex.queryAsServer).not.toHaveBeenCalled();
	});

	it("refuses someone with no player page", async () => {
		answer({ osu_id: 7 }, null);
		await expect(allowProfile({ req })).rejects.toThrow("You don't have access");
	});
});

describe("getUploadThingKey", () => {
	it("extracts the key from current ufs.sh urls", () => {
		expect(getUploadThingKey("https://4z8saciasg.ufs.sh/f/abc123.png")).toBe("abc123.png");
		expect(getUploadThingKey("https://7mc9fusyoy.ufs.sh/f/xyz")).toBe("xyz");
	});

	it("returns null for urls not hosted on UploadThing", () => {
		expect(getUploadThingKey("https://drive.google.com/file/d/123/view")).toBeNull();
		expect(getUploadThingKey("https://nyashss.s-ul.eu/abc.png")).toBeNull();
		// Look-alikes must not match: the host has to *end* with an UploadThing domain.
		expect(getUploadThingKey("https://ufs.sh.evil.com/f/key")).toBeNull();
		expect(getUploadThingKey("https://notufs.sh/f/key")).toBeNull();
	});
});
