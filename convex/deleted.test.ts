// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const DAY = 24 * 60 * 60 * 1000;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

async function setup() {
	const t = convexTest(schema, modules);
	const now = Date.now();
	const ids = await t.run(async (ctx) => {
		const skin = await ctx.db.insert("skins", {
			name: "skin",
			sources: [{ url: "https://example.com/s.osk" }],
			preview_images: []
		});
		const old = await ctx.db.insert("players", {
			name: "old",
			osu_id: 10,
			deleted_at: now - 61 * DAY,
			deleted_by: 10,
			deleted_self: true
		});
		const recent = await ctx.db.insert("players", {
			name: "recent",
			osu_id: 11,
			deleted_at: now - 59 * DAY,
			deleted_by: 11,
			deleted_self: true
		});
		const byStaff = await ctx.db.insert("players", {
			name: "by-staff",
			osu_id: 12,
			deleted_at: now - 400 * DAY,
			deleted_by: OWNER
		});
		await ctx.db.insert("playerSkins", { player_id: old, skin_id: skin, position: 0 });
		await ctx.db.insert("playerThemes", {
			player_id: old,
			theme: "{}",
			copyable: false,
			updated_at: now,
			updated_by: 10
		});
		await ctx.db.insert("skinRequests", {
			player_id: old,
			name: "req",
			download_url: "https://example.com/r.osk",
			images: { gameplay_1: "https://utfs.io/f/a", song_select: "https://utfs.io/f/b" },
			created_at: now
		});
		return { skin, old, recent, byStaff };
	});
	return { t, ids };
}

describe("purgeExpiredSelfDeleted", () => {
	it("removes only self-deleted pages past 60 days, with their links and requests", async () => {
		const { t, ids } = await setup();
		const result = await t.mutation(api.deleted.purgeExpiredSelfDeleted, { secret });
		expect(result.count).toBe(1);
		expect(result.images.sort()).toEqual(["https://utfs.io/f/a", "https://utfs.io/f/b"]);
		await t.run(async (ctx) => {
			expect(await ctx.db.get(ids.old)).toBeNull();
			expect(await ctx.db.get(ids.recent)).not.toBeNull();
			expect(await ctx.db.get(ids.byStaff)).not.toBeNull();
			expect(await ctx.db.get(ids.skin)).not.toBeNull();
			expect(await ctx.db.query("playerSkins").collect()).toHaveLength(0);
			expect(await ctx.db.query("skinRequests").collect()).toHaveLength(0);
			expect(await ctx.db.query("playerThemes").collect()).toHaveLength(0);
		});
	});

	it("tells the Deleted page which pages their players deleted", async () => {
		const { t } = await setup();
		const { players } = await t.query(api.deleted.list, { secret, actor_osu_id: OWNER });
		const self = Object.fromEntries(players.map((p) => [p.name, p.deleted_self]));
		expect(self).toEqual({ old: true, recent: true, "by-staff": false });
	});

	it("a restored page forgets it was deleted by its player", async () => {
		const { t, ids } = await setup();
		await t.mutation(api.deleted.restore, {
			secret,
			actor_osu_id: OWNER,
			table: "players",
			id: ids.recent
		});
		const row = await t.run((ctx) => ctx.db.get(ids.recent));
		expect(row?.deleted_self).toBeUndefined();
	});

	it("a staff delete never counts as the player's own", async () => {
		const { t, ids } = await setup();
		await t.run((ctx) =>
			ctx.db.patch(ids.recent, { deleted_at: undefined, deleted_by: undefined })
		);
		await t.mutation(api.players.remove, { secret, actor_osu_id: OWNER, id: ids.recent });
		const row = await t.run((ctx) => ctx.db.get(ids.recent));
		expect(row?.deleted_self).toBeUndefined();
		expect(row?.deleted_at).toBeTypeOf("number");
	});
});

describe("purge", () => {
	it("hands back every download link of the skin, for the route to trash", async () => {
		const t = convexTest(schema, modules);
		const id = await t.run((ctx) =>
			ctx.db.insert("skins", {
				name: "two",
				preview_images: ["https://u.test/a"],
				sources: [{ url: "https://drive.test/1" }, { url: "https://m.test/2" }],
				deleted_at: 1,
				deleted_by: OWNER
			})
		);
		const out = await t.mutation(api.deleted.purge, {
			secret,
			actor_osu_id: OWNER,
			table: "skins",
			id
		});
		expect(out).toEqual({
			images: ["https://u.test/a"],
			download_urls: ["https://drive.test/1", "https://m.test/2"]
		});
	});
});
