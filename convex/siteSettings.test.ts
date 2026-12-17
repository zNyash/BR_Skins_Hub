// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const ADMIN = 2;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

async function setup() {
	const t = convexTest(schema, modules);
	await t.run((ctx) => ctx.db.insert("roles", { osu_id: ADMIN, role: "admin", added_by: OWNER }));
	return t;
}
const owner = { secret, actor_osu_id: OWNER };

describe("Sign-ups switches", () => {
	it("are both on before the Owner touches them", async () => {
		const t = await setup();
		expect(await t.query(api.siteSettings.signups, owner)).toEqual({
			auto_profiles: true,
			logins: true,
			created_last_hour: 0
		});
	});

	it("change one at a time", async () => {
		const t = await setup();
		await t.mutation(api.siteSettings.setSignups, { ...owner, logins: false });
		expect(await t.query(api.siteSettings.signups, owner)).toMatchObject({
			auto_profiles: true,
			logins: false
		});
		await t.mutation(api.siteSettings.setSignups, { ...owner, auto_profiles: false });
		expect(await t.query(api.siteSettings.signups, owner)).toMatchObject({
			auto_profiles: false,
			logins: false
		});
		expect(await t.run((ctx) => ctx.db.query("siteSettings").collect())).toHaveLength(1);
	});

	it("are the Owner's only", async () => {
		const t = await setup();
		const admin = { secret, actor_osu_id: ADMIN };
		await expect(t.query(api.siteSettings.signups, admin)).rejects.toThrow();
		await expect(
			t.mutation(api.siteSettings.setSignups, { ...admin, logins: false })
		).rejects.toThrow();
	});

	it("count the pages made in the last hour", async () => {
		const t = await setup();
		const now = Date.now();
		await t.run(async (ctx) => {
			for (const at of [now - 1000, now - 30 * 60_000, now - 2 * 60 * 60_000]) {
				await ctx.db.insert("loginEvents", { osu_id: at, at, first: true, outcome: "created" });
			}
		});
		expect(await t.query(api.siteSettings.signups, owner)).toMatchObject({ created_last_hour: 2 });
	});
});
