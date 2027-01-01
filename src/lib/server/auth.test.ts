import { describe, expect, it } from "vitest";
import { isHttpError, isRedirect, type RequestEvent } from "@sveltejs/kit";
import { SignJWT } from "jose";
import { JWT_SECRET } from "$env/static/private";
import {
	assertPermissionPage,
	requirePermission,
	createSessionToken,
	sessionTokenFrom,
	SESSION_COOKIE,
	verifySessionToken
} from "./auth";

const requestWithCookie = (cookie?: string) =>
	new Request("http://localhost", { headers: cookie ? { cookie } : {} });

const secret = new TextEncoder().encode(JWT_SECRET);

const signed = (payload: Record<string, unknown>) =>
	new SignJWT(payload)
		.setProtectedHeader({ alg: "HS256" })
		.setIssuer("br-skins-hub")
		.setAudience("br-skins-hub:session")
		.setExpirationTime("1h")
		.sign(secret);

describe("verifySessionToken", () => {
	it("reads back the session a token was made for", async () => {
		const token = await createSessionToken("s1");
		expect(await verifySessionToken(token)).toBe("s1");
	});

	it("rejects a token signed with the secret but without our issuer and audience", async () => {
		const token = await new SignJWT({ sid: "s1" })
			.setProtectedHeader({ alg: "HS256" })
			.sign(secret);
		expect(await verifySessionToken(token)).toBeNull();
	});

	it("rejects our own token without a session ID", async () => {
		expect(await verifySessionToken(await signed({ osu_id: 42 }))).toBeNull();
		expect(await verifySessionToken(await signed({ sid: 1 }))).toBeNull();
	});
});

describe("sessionTokenFrom", () => {
	it("reads the token from the session cookie among others", () => {
		expect(sessionTokenFrom(requestWithCookie(`a=1; ${SESSION_COOKIE}=abc`))).toBe("abc");
	});

	it("ignores the old cookie name", () => {
		expect(sessionTokenFrom(requestWithCookie("session=abc"))).toBeUndefined();
	});
});

describe("assertPermissionPage", () => {
	const redirectTarget = (user: App.Locals["user"]) => {
		const locals = { user } as App.Locals;
		try {
			assertPermissionPage(locals, "dashboard.home");
		} catch (e) {
			if (isRedirect(e)) return e.location;
			throw e;
		}
		return null;
	};

	it("sends visitors without a session to the login", () => {
		expect(redirectTarget(null)).toBe("/auth/login");
	});

	it("sends people without the permission to the home page", () => {
		expect(redirectTarget({ osu_id: 1, role: null, translator: false, session_id: null })).toBe(
			"/"
		);
	});
});

describe("requirePermission", () => {
	const status = (
		user: App.Locals["user"],
		permission: Parameters<typeof requirePermission>[1]
	) => {
		try {
			requirePermission({ locals: { user } } as RequestEvent, permission);
		} catch (e) {
			if (isHttpError(e)) return e.status;
			throw e;
		}
		return 200;
	};

	it("is 401 without a login, 403 without the permission", () => {
		expect(status(null, "content.edit")).toBe(401);
		expect(
			status({ osu_id: 1, role: "moderator", translator: false, session_id: null }, "content.edit")
		).toBe(403);
	});

	it("lets the right role through", () => {
		expect(
			status({ osu_id: 1, role: "admin", translator: false, session_id: null }, "content.edit")
		).toBe(200);
		expect(
			status({ osu_id: 1, role: "admin", translator: false, session_id: null }, "badges.give")
		).toBe(403);
		expect(
			status({ osu_id: 1, role: "owner", translator: false, session_id: null }, "badges.give")
		).toBe(200);
	});
});
