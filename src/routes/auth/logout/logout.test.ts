import type { RequestEvent } from "@sveltejs/kit";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { POST } from "./+server";

const { mutateAsServer } = vi.hoisted(() => ({ mutateAsServer: vi.fn() }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer }));
vi.mock("$lib/server/auth", () => ({
	SESSION_COOKIE: "__Host-session",
	LOGIN_NOTICE_COOKIE: "__Host-login_notice",
	COOKIE_OPTIONS: { path: "/", httpOnly: true, secure: true, sameSite: "lax" }
}));

function logout(user: { session_id: string | null } | null) {
	const remove = vi.fn();
	const event = { cookies: { delete: remove }, locals: { user } } as unknown as RequestEvent;
	return { event, remove };
}
// A __Host- cookie is only deleted when the delete also says Secure; otherwise the browser keeps it.
const secure = expect.objectContaining({ secure: true });

beforeEach(() => {
	mutateAsServer.mockReset();
});

describe("POST /auth/logout", () => {
	it("ends the session and deletes its cookies", async () => {
		const { event, remove } = logout({ session_id: "s1" });
		expect((await POST(event)).status).toBe(204);
		expect(mutateAsServer).toHaveBeenCalledWith(expect.anything(), { session_id: "s1" });
		expect(remove).toHaveBeenCalledWith("__Host-session", secure);
		expect(remove).toHaveBeenCalledWith("__Host-login_notice", secure);
	});

	it("still deletes the cookie with nobody signed in", async () => {
		const { event, remove } = logout(null);
		expect((await POST(event)).status).toBe(204);
		expect(mutateAsServer).not.toHaveBeenCalled();
		expect(remove).toHaveBeenCalledWith("__Host-session", secure);
	});

	it("keeps the cookie when the session couldn't be ended", async () => {
		mutateAsServer.mockRejectedValue(new Error("convex down"));
		const { event, remove } = logout({ session_id: "s1" });
		await expect(POST(event)).rejects.toThrow("convex down");
		expect(remove).not.toHaveBeenCalled();
	});
});
