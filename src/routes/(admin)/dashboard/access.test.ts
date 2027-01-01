import { isRedirect } from "@sveltejs/kit";
import { describe, expect, it, vi } from "vitest";
import { load as adminLayout } from "../+layout.server";
import { load as dashboardLayout } from "./+layout.server";
import { load as home } from "./+page.server";
import { load as translations } from "./translations/+page.server";

const { mocks } = vi.hoisted(() => ({
	mocks: {
		query: vi.fn(async () => ["staff data"]),
		queryAsServer: vi.fn(async () => ({ rows: [], names: [] }))
	}
}));
vi.mock("$lib/server/convex", () => ({
	convex: { query: mocks.query },
	queryAsServer: mocks.queryAsServer
}));

const translator = { user: { osu_id: 7, role: null, translator: true } };
const nobody = { user: { osu_id: 8, role: null, translator: false } };
const event = (locals: object) =>
	({ locals, cookies: { get: () => undefined }, depends: () => {} }) as never;

async function redirectOf(run: () => unknown): Promise<string | null> {
	try {
		await run();
		return null;
	} catch (e) {
		if (isRedirect(e)) return e.location;
		throw e;
	}
}

describe("dashboard access for a Translator with no role", () => {
	it("passes the admin and dashboard gates, with no staff data", async () => {
		expect(await redirectOf(() => adminLayout(event(translator)))).toBeNull();
		const data = await dashboardLayout(event(translator));
		// staff: false is what makes +layout.ts give empty lists (kept-lists.svelte.test.ts).
		expect(data).toEqual({ staff: false, viewer: 7, layout: expect.anything() });
		expect(mocks.query).not.toHaveBeenCalled();
	});

	it("loads the Translations page", async () => {
		expect(await translations(event(translator))).toEqual({ rows: [], names: [] });
		expect(mocks.queryAsServer).toHaveBeenCalledWith(expect.anything(), { actor_osu_id: 7 });
	});

	it("sends /dashboard to the Translations page", async () => {
		expect(await redirectOf(() => home(event(translator)))).toBe("/dashboard/translations");
	});

	it("sends someone with no section home, and someone logged out to the login", async () => {
		expect(await redirectOf(() => adminLayout(event(nobody)))).toBe("/");
		expect(await redirectOf(() => dashboardLayout(event(nobody)))).toBe("/");
		expect(await redirectOf(() => adminLayout(event({ user: null })))).toBe("/auth/login");
	});
});
