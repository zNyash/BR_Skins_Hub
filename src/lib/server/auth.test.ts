import { describe, expect, it } from "vitest";
import { isRedirect } from "@sveltejs/kit";
import { SignJWT } from "jose";
import { ADMIN_OSU_IDS, JWT_SECRET } from "$env/static/private";
import {
	assertAdminPage,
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

describe("assertAdminPage", () => {
	const adminId = Number(ADMIN_OSU_IDS.split(",")[0]);
	const redirectTarget = (locals: App.Locals) => {
		try {
			assertAdminPage(locals);
		} catch (e) {
			if (isRedirect(e)) return e.location;
			throw e;
		}
		return null;
	};

	it("sends visitors without a session to the login", () => {
		expect(redirectTarget({ user: null })).toBe("/auth/login");
	});

	it("sends non-admins to the home page", () => {
		expect(redirectTarget({ user: { osu_id: adminId + 1 } })).toBe("/");
	});

	it("lets admins through", () => {
		expect(redirectTarget({ user: { osu_id: adminId } })).toBeNull();
	});
});
