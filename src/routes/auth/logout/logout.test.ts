import { isRedirect, type RequestEvent } from "@sveltejs/kit";
import { describe, expect, it, vi } from "vitest";
import { POST } from "./+server";

vi.mock("$lib/server/auth", () => ({
	SESSION_COOKIE: "__Host-session",
	COOKIE_OPTIONS: { path: "/", httpOnly: true, secure: true, sameSite: "lax" }
}));

describe("POST /auth/logout", () => {
	// A __Host- cookie is only deleted when the delete also says Secure; otherwise the browser keeps it.
	it("deletes the session cookie with Secure and goes home", async () => {
		const remove = vi.fn();
		const event = { cookies: { delete: remove } } as unknown as RequestEvent;
		try {
			await POST(event);
			expect.unreachable();
		} catch (err) {
			expect(isRedirect(err) && err.location).toBe("/");
		}
		expect(remove).toHaveBeenCalledWith(
			"__Host-session",
			expect.objectContaining({ secure: true })
		);
	});
});
