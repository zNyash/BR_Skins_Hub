// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OSU_ID = 3;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
});

describe("getUser", () => {
	it("finds a player page made after the user logged in", async () => {
		const t = convexTest(schema, modules);
		await t.run((ctx) => ctx.db.insert("authUsers", { osu_id: OSU_ID, username: "me" }));
		const playerId = await t.run((ctx) =>
			ctx.db.insert("players", { name: "me", osu_id: OSU_ID, hue: 120 })
		);

		const user = await t.query(api.auth.getUser, { secret, osu_id: OSU_ID });
		expect(user).toMatchObject({ player_id: playerId, hue: 120 });
	});

	it("drops the page once it's deleted", async () => {
		const t = convexTest(schema, modules);
		await t.run((ctx) =>
			ctx.db.insert("players", { name: "me", osu_id: OSU_ID, deleted_at: 1, deleted_by: 1 })
		);
		await t.run((ctx) => ctx.db.insert("authUsers", { osu_id: OSU_ID, username: "me" }));

		const user = await t.query(api.auth.getUser, { secret, osu_id: OSU_ID });
		expect(user).toMatchObject({ player_id: null, hue: null });
	});
});

describe("login", () => {
	const NOW = Date.UTC(2026, 11, 17, 12, 30);
	const OWNER = 1;
	const MOD = 2;
	const passingAccount = {
		country_code: "BR",
		is_bot: false,
		is_restricted: false,
		join_date: "2020-01-01T00:00:00Z",
		play_time: 100_000,
		monthly_playcounts: [1, 2, 3, 4, 5, 6].map((m) => ({ start_date: `2025-0${m}-01`, count: 5 }))
	};
	const login = (t: ReturnType<typeof convexTest>, over: Record<string, unknown> = {}) =>
		t.mutation(api.auth.login, {
			secret,
			osu_id: OSU_ID,
			username: "me",
			previous_usernames: [],
			account: passingAccount,
			...over
		});
	const players = (t: ReturnType<typeof convexTest>) =>
		t.run((ctx) => ctx.db.query("players").collect());
	const events = (t: ReturnType<typeof convexTest>) =>
		t.run((ctx) => ctx.db.query("loginEvents").collect());
	const inboxOf = (t: ReturnType<typeof convexTest>, osu_id: number) =>
		t.run((ctx) =>
			ctx.db
				.query("inbox")
				.withIndex("by_recipient", (q) => q.eq("osu_id", osu_id))
				.collect()
		);
	const addCreated = (t: ReturnType<typeof convexTest>, at: number, count = 25) =>
		t.run(async (ctx) => {
			for (let i = 0; i < count; i++) {
				await ctx.db.insert("loginEvents", {
					osu_id: 1000 + i,
					at,
					first: true,
					outcome: "created"
				});
			}
		});

	beforeEach(() => {
		vi.useFakeTimers();
		vi.setSystemTime(NOW);
		vi.stubEnv("OWNER_OSU_ID", String(OWNER));
	});

	it("saves osu!'s avatar address", async () => {
		const t = convexTest(schema, modules);
		await login(t, { avatar_url: "https://a.ppy.sh/1?1700000000.png" });
		expect((await players(t))[0].avatar_url).toBe("https://a.ppy.sh/1?1700000000.png");
		await login(t, { avatar_url: "https://a.ppy.sh/1?1800000000.png" });
		expect((await players(t))[0].avatar_url).toBe("https://a.ppy.sh/1?1800000000.png");
	});

	it("makes a page for a new Brazilian account, once", async () => {
		const t = convexTest(schema, modules);
		expect(await login(t)).toMatchObject({
			session: true,
			outcome: "created",
			player_osu_id: OSU_ID
		});
		expect(await login(t)).toMatchObject({ session: true, outcome: "existing_player" });
		expect(await players(t)).toHaveLength(1);
		expect((await events(t)).map((e) => e.first)).toEqual([true, false]);
		expect((await inboxOf(t, OSU_ID)).map((m) => m.kind)).toEqual(["profile_created"]);
	});

	it("gives no page to an account that fails a check", async () => {
		const t = convexTest(schema, modules);
		const result = await login(t, { account: { ...passingAccount, country_code: "PT" } });
		expect(result).toMatchObject({ session: true, outcome: "no_page_checks", problem: "not_br" });
		expect(await players(t)).toHaveLength(0);
		expect((await events(t))[0]).toMatchObject({ outcome: "no_page_checks", problem: "not_br" });
	});

	it("gives no page while automatic profiles are paused", async () => {
		const t = convexTest(schema, modules);
		await t.run((ctx) => ctx.db.insert("siteSettings", { auto_profiles_off: true }));
		expect(await login(t)).toMatchObject({ session: true, outcome: "no_page_paused" });
		expect(await players(t)).toHaveLength(0);
	});

	it("blocks logins while they're paused, except for staff", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			await ctx.db.insert("siteSettings", { logins_off: true });
			await ctx.db.insert("roles", { osu_id: MOD, role: "moderator", added_by: OWNER });
		});
		expect(await login(t)).toMatchObject({ session: false, outcome: "blocked_paused" });
		expect(await t.run((ctx) => ctx.db.query("authUsers").collect())).toHaveLength(0);
		expect(await login(t, { osu_id: MOD })).toMatchObject({ session: true });
		expect(await login(t, { osu_id: OWNER })).toMatchObject({ session: true });
	});

	it("stops at 25 pages in the last hour and tells the Owner once per hour", async () => {
		const t = convexTest(schema, modules);
		await addCreated(t, NOW - 59 * 60 * 1000);
		expect(await login(t)).toMatchObject({ session: true, outcome: "no_page_capped" });
		expect(await login(t, { osu_id: 77 })).toMatchObject({ outcome: "no_page_capped" });
		expect(await players(t)).toHaveLength(0);
		expect((await inboxOf(t, OWNER)).map((m) => m.kind)).toEqual(["signup_cap_reached"]);
	});

	it("doesn't count pages made more than an hour ago", async () => {
		const t = convexTest(schema, modules);
		await addCreated(t, NOW - 61 * 60 * 1000);
		expect(await login(t)).toMatchObject({ outcome: "created" });
	});

	const sessions = (t: ReturnType<typeof convexTest>) =>
		t.run((ctx) => ctx.db.query("sessions").collect());
	const client = { browser: "Chrome", os: "Windows", city: "São Paulo", country: "BR" };

	it("adds a session for the client and returns its ID", async () => {
		const t = convexTest(schema, modules);
		const result = await login(t, { client });
		const rows = await sessions(t);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ ...client, osu_id: OSU_ID, last_used_at: NOW });
		expect(result.session_id).toBe(rows[0]._id);
	});

	it("replaces the session this browser already had", async () => {
		const t = convexTest(schema, modules);
		const first = await login(t, { client });
		const second = await login(t, { client, replaces_session: first.session_id });
		expect((await sessions(t)).map((r) => r._id)).toEqual([second.session_id]);
		await login(t, { client, replaces_session: "garbage" });
		expect(await sessions(t)).toHaveLength(2);
	});

	it("adds no session without a client", async () => {
		const t = convexTest(schema, modules);
		const result = await login(t);
		expect(result.session).toBe(true);
		expect(result.session_id).toBeUndefined();
		expect(await sessions(t)).toHaveLength(0);
	});

	it("leaves sessions alone while logins are paused", async () => {
		const t = convexTest(schema, modules);
		const old = await t.run(async (ctx) => {
			await ctx.db.insert("siteSettings", { logins_off: true });
			return await ctx.db.insert("sessions", { osu_id: OSU_ID, last_used_at: NOW });
		});
		const result = await login(t, { client, replaces_session: old });
		expect(result.session).toBe(false);
		expect(result.session_id).toBeUndefined();
		expect((await sessions(t)).map((r) => r._id)).toEqual([old]);
	});

	it("never brings back a deleted page", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			await ctx.db.insert("players", {
				name: "me",
				osu_id: OSU_ID,
				deleted_at: 500,
				deleted_by: OSU_ID,
				deleted_self: true
			});
			await ctx.db.insert("players", { name: "x", osu_id: 9, deleted_at: 1, deleted_by: OWNER });
		});
		expect(await login(t)).toMatchObject({
			session: true,
			outcome: "self_deleted",
			deleted_at: 500
		});
		expect(await login(t, { osu_id: 9 })).toMatchObject({ outcome: "deleted_by_staff" });
		expect((await players(t)).filter((p) => p.deleted_at === undefined)).toHaveLength(0);
	});
});
