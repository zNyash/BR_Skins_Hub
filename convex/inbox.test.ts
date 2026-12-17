// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const SELF = 3;
const OTHER = 4;
const DAY = 24 * 60 * 60 * 1000;

afterEach(() => {
	vi.useRealTimers();
});

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

const notFound = expect.objectContaining({ data: expect.objectContaining({ status: 404 }) });

type Row = { osu_id: number; created_at: number; read_at?: number };
async function seed(rows: Row[]) {
	const t = convexTest(schema, modules);
	await t.run(async (ctx) => {
		for (const row of rows) {
			await ctx.db.insert("inbox", {
				kind: "skin_request_declined",
				skin_name: "Skin",
				...row
			});
		}
	});
	return t;
}

describe("mine", () => {
	it("counts only unread messages", async () => {
		const t = await seed([
			{ osu_id: SELF, created_at: 1 },
			{ osu_id: SELF, created_at: 2, read_at: 5 },
			{ osu_id: OTHER, created_at: 3 }
		]);
		const res = await t.query(api.inbox.mine, { secret, actor_osu_id: SELF });
		expect(res.unread).toBe(1);
		expect(res.messages).toHaveLength(2);
	});

	it("returns the newest 30, newest first, and counts unread beyond them", async () => {
		const t = await seed(Array.from({ length: 35 }, (_, i) => ({ osu_id: SELF, created_at: i })));
		const res = await t.query(api.inbox.mine, { secret, actor_osu_id: SELF });
		expect(res.messages).toHaveLength(30);
		expect(res.messages[0].created_at).toBe(34);
		expect(res.messages[29].created_at).toBe(5);
		expect(res.unread).toBe(35);
	});
});

describe("markAllRead", () => {
	it("marks only the actor's messages", async () => {
		const t = await seed([
			{ osu_id: SELF, created_at: 1 },
			{ osu_id: OTHER, created_at: 2 }
		]);
		await t.mutation(api.inbox.markAllRead, { secret, actor_osu_id: SELF });
		expect((await t.query(api.inbox.mine, { secret, actor_osu_id: SELF })).unread).toBe(0);
		expect((await t.query(api.inbox.mine, { secret, actor_osu_id: OTHER })).unread).toBe(1);
	});
});

describe("remove", () => {
	it("deletes the actor's message", async () => {
		const t = await seed([{ osu_id: SELF, created_at: 1 }]);
		const [{ _id }] = (await t.query(api.inbox.mine, { secret, actor_osu_id: SELF })).messages;
		await t.mutation(api.inbox.remove, { secret, actor_osu_id: SELF, id: _id });
		expect((await t.query(api.inbox.mine, { secret, actor_osu_id: SELF })).messages).toHaveLength(
			0
		);
	});

	it("404s for someone else's message", async () => {
		const t = await seed([{ osu_id: OTHER, created_at: 1 }]);
		const [{ _id }] = (await t.query(api.inbox.mine, { secret, actor_osu_id: OTHER })).messages;
		await expect(
			t.mutation(api.inbox.remove, { secret, actor_osu_id: SELF, id: _id })
		).rejects.toEqual(notFound);
	});
});

describe("cleanup", () => {
	it("deletes messages read over 90 days ago and keeps the rest", async () => {
		vi.useFakeTimers();
		const now = Date.now();
		const t = await seed([
			{ osu_id: SELF, created_at: 1, read_at: now - 91 * DAY },
			{ osu_id: SELF, created_at: 2, read_at: now - 89 * DAY },
			{ osu_id: SELF, created_at: 3 }
		]);
		await t.mutation(internal.inbox.cleanup, {});
		const rows = await t.run((ctx) => ctx.db.query("inbox").collect());
		expect(rows.map((r) => r.created_at).sort()).toEqual([2, 3]);
	});
});

describe("purge a player", () => {
	it("removes their requests and inbox, and returns the request images", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			const playerId = await ctx.db.insert("players", {
				name: "gone",
				osu_id: SELF,
				deleted_at: Date.now(),
				deleted_by: OWNER
			});
			await ctx.db.insert("skinRequests", {
				player_id: playerId,
				name: "Pending",
				download_url: "https://example.com/s.osk",
				images: { gameplay_1: "https://u.test/g1.webp", song_select: "https://u.test/ss.webp" },
				created_at: 1
			});
			await ctx.db.insert("inbox", {
				osu_id: SELF,
				kind: "skin_request_declined",
				skin_name: "Old",
				created_at: 1
			});
		});
		const player = await t.run(async (ctx) => (await ctx.db.query("players").first())!);
		const out = await t.mutation(api.deleted.purge, {
			secret,
			actor_osu_id: OWNER,
			table: "players",
			id: player._id
		});
		expect(out.images).toEqual(["https://u.test/g1.webp", "https://u.test/ss.webp"]);
		expect(await t.run((ctx) => ctx.db.query("skinRequests").collect())).toHaveLength(0);
		expect(await t.run((ctx) => ctx.db.query("inbox").collect())).toHaveLength(0);
	});
});
