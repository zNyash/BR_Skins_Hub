// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const ADMIN = 2;
const SELF = 3;
const OTHER = 4;
const NOW = Date.UTC(2026, 11, 31, 12, 0);
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

beforeEach(() => {
	vi.useFakeTimers();
	vi.setSystemTime(NOW);
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});
afterEach(() => {
	vi.useRealTimers();
});

type T = ReturnType<typeof convexTest>;
const addSession = (t: T, osu_id: number, over: Record<string, unknown> = {}) =>
	t.run((ctx) => ctx.db.insert("sessions", { osu_id, last_used_at: NOW, ...over }));
const rows = (t: T) => t.run((ctx) => ctx.db.query("sessions").collect());
const owners = async (t: T) => (await rows(t)).map((r) => r.osu_id).sort();
const status = (code: number) =>
	expect.objectContaining({ data: expect.objectContaining({ status: code }) });

describe("mine", () => {
	it("lists only the actor's sessions, last used first, with null for what is unknown", async () => {
		const t = convexTest(schema, modules);
		const older = await addSession(t, SELF, { last_used_at: NOW - DAY });
		const newer = await addSession(t, SELF, {
			browser: "Chrome",
			os: "Windows",
			city: "São Paulo",
			country: "BR"
		});
		await addSession(t, OTHER);

		expect(await t.query(api.sessions.mine, { secret, actor_osu_id: SELF })).toEqual([
			{
				id: newer,
				browser: "Chrome",
				os: "Windows",
				city: "São Paulo",
				country: "BR",
				created_at: expect.any(Number),
				last_used_at: NOW
			},
			{
				id: older,
				browser: null,
				os: null,
				city: null,
				country: null,
				created_at: expect.any(Number),
				last_used_at: NOW - DAY
			}
		]);
	});
});

describe("endOwn", () => {
	it("ends one of your own sessions", async () => {
		const t = convexTest(schema, modules);
		const id = await addSession(t, SELF);
		await t.mutation(api.sessions.endOwn, { secret, actor_osu_id: SELF, id });
		expect(await rows(t)).toEqual([]);
	});

	it("answers 404 for someone else's, an ended one and a garbage ID", async () => {
		const t = convexTest(schema, modules);
		const theirs = await addSession(t, OTHER);
		const gone = await addSession(t, SELF);
		await t.run((ctx) => ctx.db.delete(gone));

		for (const id of [theirs, gone, "garbage"]) {
			await expect(
				t.mutation(api.sessions.endOwn, { secret, actor_osu_id: SELF, id })
			).rejects.toThrow(status(404));
		}
		expect(await owners(t)).toEqual([OTHER]);
	});
});

describe("endAllOwn", () => {
	it("ends all of yours and leaves other people's", async () => {
		const t = convexTest(schema, modules);
		await addSession(t, SELF);
		await addSession(t, SELF);
		await addSession(t, OTHER);
		await t.mutation(api.sessions.endAllOwn, { secret, actor_osu_id: SELF });
		expect(await owners(t)).toEqual([OTHER]);
	});
});

describe("end", () => {
	it("ends the session, and again is fine", async () => {
		const t = convexTest(schema, modules);
		const id = await addSession(t, SELF);
		await t.mutation(api.sessions.end, { secret, session_id: id });
		expect(await rows(t)).toEqual([]);
		await expect(t.mutation(api.sessions.end, { secret, session_id: id })).resolves.toBeNull();
	});
});

describe("touch", () => {
	const saved = { browser: "Chrome", os: "Windows", city: "Curitiba", country: "BR" };
	const client = { browser: "Firefox", os: "Linux", country: "BR" };

	it("changes nothing while the last use is under a day old", async () => {
		const t = convexTest(schema, modules);
		const last_used_at = NOW - DAY + 1;
		const id = await addSession(t, SELF, { ...saved, last_used_at });
		await t.mutation(api.sessions.touch, { secret, session_id: id, client });
		expect((await rows(t))[0]).toMatchObject({ ...saved, last_used_at });
	});

	it("saves the time and the client once the last use is a day old", async () => {
		const t = convexTest(schema, modules);
		const id = await addSession(t, SELF, { ...saved, last_used_at: NOW - DAY });
		await t.mutation(api.sessions.touch, { secret, session_id: id, client });
		const [row] = await rows(t);
		expect(row).toMatchObject({ ...client, last_used_at: NOW });
		expect(row.city).toBeUndefined();
	});

	it("is fine with a session that ended", async () => {
		const t = convexTest(schema, modules);
		await expect(
			t.mutation(api.sessions.touch, { secret, session_id: "garbage", client })
		).resolves.toBeNull();
	});
});

describe("endAllOf", () => {
	it("lets the Owner end all of someone's sessions", async () => {
		const t = convexTest(schema, modules);
		await addSession(t, SELF);
		await addSession(t, SELF);
		await addSession(t, OTHER);
		await t.mutation(api.sessions.endAllOf, { secret, actor_osu_id: OWNER, osu_id: SELF });
		expect(await owners(t)).toEqual([OTHER]);
	});

	it("refuses an Admin", async () => {
		const t = convexTest(schema, modules);
		await t.run((ctx) => ctx.db.insert("roles", { osu_id: ADMIN, role: "admin", added_by: OWNER }));
		await addSession(t, SELF);
		await expect(
			t.mutation(api.sessions.endAllOf, { secret, actor_osu_id: ADMIN, osu_id: SELF })
		).rejects.toThrow(status(403));
		expect(await rows(t)).toHaveLength(1);
	});
});

describe("cleanup", () => {
	it("deletes sessions over 30 days old and keeps the rest", async () => {
		const t = convexTest(schema, modules);
		vi.setSystemTime(NOW - 30 * DAY - 1);
		await addSession(t, OTHER);
		vi.setSystemTime(NOW - 30 * DAY + 1);
		await addSession(t, SELF);
		vi.setSystemTime(NOW);
		await t.mutation(internal.sessions.cleanup, {});
		expect(await owners(t)).toEqual([SELF]);
	});
});

describe("deleting a page", () => {
	it("ends the player's sessions when they delete it themselves", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			await ctx.db.insert("players", { name: "me", osu_id: SELF });
			await ctx.db.insert("authUsers", { osu_id: SELF, username: "me" });
		});
		await addSession(t, SELF);
		await addSession(t, SELF);
		await addSession(t, OTHER);
		await t.mutation(api.players.deleteOwn, { secret, actor_osu_id: SELF, username: "me" });
		expect(await owners(t)).toEqual([OTHER]);
	});

	it("keeps them when staff delete it", async () => {
		const t = convexTest(schema, modules);
		const id = await t.run((ctx) => ctx.db.insert("players", { name: "me", osu_id: SELF }));
		await addSession(t, SELF);
		await t.mutation(api.players.remove, { secret, actor_osu_id: OWNER, id });
		expect(await owners(t)).toEqual([SELF]);
	});
});
