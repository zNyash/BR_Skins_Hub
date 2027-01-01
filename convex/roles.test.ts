// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

describe("setRole", () => {
	it("refuses the Owner, whose role comes from the environment", async () => {
		const t = convexTest(schema, modules);
		await expect(
			t.mutation(api.roles.setRole, { secret, actor_osu_id: OWNER, osu_id: OWNER, role: "admin" })
		).rejects.toThrow(expect.objectContaining({ data: expect.objectContaining({ status: 409 }) }));
		expect(await t.run((ctx) => ctx.db.query("roles").collect())).toEqual([]);
	});
});

describe("viewer", () => {
	const SELF = 3;

	it("finds the person from their session", async () => {
		const t = convexTest(schema, modules);
		const id = await t.run(async (ctx) => {
			await ctx.db.insert("authUsers", { osu_id: SELF, username: "me", locale: "pt" });
			await ctx.db.insert("roles", { osu_id: SELF, role: "moderator", added_by: OWNER });
			return await ctx.db.insert("sessions", { osu_id: SELF, last_used_at: 500 });
		});
		expect(await t.query(api.roles.viewer, { secret, session_id: id })).toEqual({
			osu_id: SELF,
			role: "moderator",
			translator: false,
			locale: "pt",
			last_used_at: 500
		});
	});

	it("is nobody with an ended session, a garbage ID or nothing", async () => {
		const t = convexTest(schema, modules);
		const id = await t.run(async (ctx) => {
			const id = await ctx.db.insert("sessions", { osu_id: SELF, last_used_at: 500 });
			await ctx.db.delete(id);
			return id;
		});
		expect(await t.query(api.roles.viewer, { secret, session_id: id })).toBeNull();
		expect(await t.query(api.roles.viewer, { secret, session_id: "garbage" })).toBeNull();
		expect(await t.query(api.roles.viewer, { secret })).toBeNull();
	});

	it("still takes an osu! ID, with no session", async () => {
		const t = convexTest(schema, modules);
		expect(await t.query(api.roles.viewer, { secret, osu_id: OWNER })).toEqual({
			osu_id: OWNER,
			role: "owner",
			translator: false,
			locale: null,
			last_used_at: null
		});
	});
});
