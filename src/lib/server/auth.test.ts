import { describe, expect, it } from "vitest";
import { isHttpError, isRedirect, type RequestEvent } from "@sveltejs/kit";
import { SignJWT } from "jose";
import { JWT_SECRET } from "$env/static/private";
import {
	assertPermissionPage,
	requirePermission,
	createSessionToken,
	readSessionFromRequest,
	SESSION_COOKIE,
	verifySessionToken
} from "./auth";

const requestWithCookie = (cookie?: string) =>
	new Request("http://localhost", { headers: cookie ? { cookie } : {} });

const secret = new TextEncoder().encode(JWT_SECRET);

describe("verifySessionToken", () => {
	it("reads back exactly the user a session token was made for", async () => {
		const token = await createSessionToken({ osu_id: 42 });
		expect(await verifySessionToken(token)).toEqual({ osu_id: 42 });
	});

	it("rejects a token signed with the secret but without our issuer and audience", async () => {
		const token = await new SignJWT({ osu_id: 1 })
			.setProtectedHeader({ alg: "HS256" })
			.sign(secret);
		expect(await verifySessionToken(token)).toBeNull();
	});

	it("rejects a valid token whose osu_id isn't a number", async () => {
		const token = await new SignJWT({ osu_id: "1" })
			.setProtectedHeader({ alg: "HS256" })
			.setIssuer("br-skins-hub")
			.setAudience("br-skins-hub:session")
			.setExpirationTime("1h")
			.sign(secret);
		expect(await verifySessionToken(token)).toBeNull();
	});

	it("rejects garbage", async () => {
		expect(await verifySessionToken("garbage")).toBeNull();
	});
});

describe("readSessionFromRequest", () => {
	it("reads the user from the session cookie among others", async () => {
		const token = await createSessionToken({ osu_id: 42 });
		const user = await readSessionFromRequest(requestWithCookie(`a=1; ${SESSION_COOKIE}=${token}`));
		expect(user).toEqual({ osu_id: 42 });
	});

	it("ignores the old cookie name", async () => {
		const token = await createSessionToken({ osu_id: 42 });
		expect(await readSessionFromRequest(requestWithCookie(`session=${token}`))).toBeNull();
	});

	it("is null without a cookie header", async () => {
		expect(await readSessionFromRequest(requestWithCookie())).toBeNull();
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
		expect(redirectTarget({ osu_id: 1, role: null, translator: false })).toBe("/");
	});

	it("lets staff with the permission through", () => {
		expect(redirectTarget({ osu_id: 1, role: "moderator", translator: false })).toBeNull();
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
		expect(status({ osu_id: 1, role: "moderator", translator: false }, "content.edit")).toBe(403);
	});

	it("lets the right role through", () => {
		expect(status({ osu_id: 1, role: "admin", translator: false }, "content.edit")).toBe(200);
		expect(status({ osu_id: 1, role: "admin", translator: false }, "badges.give")).toBe(403);
		expect(status({ osu_id: 1, role: "owner", translator: false }, "badges.give")).toBe(200);
	});
});
