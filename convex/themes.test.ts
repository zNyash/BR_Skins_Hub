// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const ADMIN = 2;
const MOD = 3;
const SELF = 4;
const SOURCE = 5;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const selfId = await ctx.db.insert("players", { name: "self", osu_id: SELF, hue: 10 });
		const sourceId = await ctx.db.insert("players", { name: "source", osu_id: SOURCE, hue: 200 });
		await ctx.db.insert("playerThemes", {
			player_id: sourceId,
			theme: '{"source":true}',
			copyable: true,
			updated_at: 1,
			updated_by: SOURCE
		});
		await ctx.db.insert("authUsers", { osu_id: SELF, username: "self" });
		await ctx.db.insert("roles", { osu_id: ADMIN, role: "admin", added_by: OWNER });
		await ctx.db.insert("roles", { osu_id: MOD, role: "moderator", added_by: OWNER });
		return { selfId, sourceId };
	});
	const row = (playerId: typeof ids.selfId) =>
		t.run((ctx) =>
			ctx.db
				.query("playerThemes")
				.withIndex("by_player", (q) => q.eq("player_id", playerId))
				.unique()
		);
	const hue = async (playerId: typeof ids.selfId) =>
		(await t.run((ctx) => ctx.db.get(playerId)))?.hue;
	return { t, ...ids, row, hue };
}

const status = (code: number) =>
	expect.objectContaining({ data: expect.objectContaining({ status: code }) });

describe("saveOwn", () => {
	it("stores the theme and the hue, and clears copied_from", async () => {
		const { t, selfId, sourceId, row, hue } = await setup();
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		expect((await row(selfId))?.copied_from).toBe(sourceId);

		await t.mutation(api.themes.saveOwn, {
			secret,
			actor_osu_id: SELF,
			theme: '{"mine":true}',
			hue: 99,
			copyable: true
		});
		expect(await row(selfId)).toMatchObject({
			theme: '{"mine":true}',
			copyable: true,
			updated_by: SELF
		});
		expect((await row(selfId))?.copied_from).toBeUndefined();
		expect(await hue(selfId)).toBe(99);
	});

	it("keeps copied_from when only copyable or the hue changes", async () => {
		const { t, selfId, sourceId, row } = await setup();
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		await t.mutation(api.themes.saveOwn, {
			secret,
			actor_osu_id: SELF,
			theme: '{"source":true}',
			hue: 5,
			copyable: true
		});
		expect(await row(selfId)).toMatchObject({ copyable: true, copied_from: sourceId });
	});

	it("rejects a theme over 32 KB and clears the hue on null", async () => {
		const { t, selfId, hue } = await setup();
		await expect(
			t.mutation(api.themes.saveOwn, {
				secret,
				actor_osu_id: SELF,
				theme: "x".repeat(32_769),
				hue: 1,
				copyable: false
			})
		).rejects.toEqual(status(413));
		await t.mutation(api.themes.saveOwn, {
			secret,
			actor_osu_id: SELF,
			theme: "{}",
			hue: null,
			copyable: false
		});
		expect(await hue(selfId)).toBeUndefined();
	});
});

describe("copy", () => {
	it("takes the theme and the hue, and records the source", async () => {
		const { t, selfId, sourceId, row, hue } = await setup();
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		expect(await row(selfId)).toMatchObject({
			theme: '{"source":true}',
			copyable: false,
			copied_from: sourceId
		});
		expect(await hue(selfId)).toBe(200);
	});

	it("gives the copier no hue when the source has none", async () => {
		const { t, selfId, sourceId, hue } = await setup();
		await t.run((ctx) => ctx.db.patch(sourceId, { hue: undefined }));
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		expect(await hue(selfId)).toBeUndefined();
	});

	it.each([
		[
			"isn't copyable",
			async (s: Awaited<ReturnType<typeof setup>>) => {
				const r = await s.row(s.sourceId);
				await s.t.run((ctx) => ctx.db.patch(r!._id, { copyable: false }));
				return SOURCE;
			},
			404
		],
		[
			"is hidden",
			async (s: Awaited<ReturnType<typeof setup>>) => {
				await s.t.run((ctx) => ctx.db.patch(s.sourceId, { disabled_at: 1 }));
				return SOURCE;
			},
			404
		],
		["is yourself", async () => SELF, 400]
	])("fails when the source %s, and writes no row", async (_why, prepare, code) => {
		const s = await setup();
		const from = await prepare(s);
		await expect(
			s.t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: from })
		).rejects.toEqual(status(code));
		expect(await s.row(s.selfId)).toBeNull();
		expect(await s.hue(s.selfId)).toBe(10);
	});

	it("fails 403 for someone without a page", async () => {
		const { t } = await setup();
		await expect(
			t.mutation(api.themes.copy, { secret, actor_osu_id: 999, from_osu_id: SOURCE })
		).rejects.toEqual(status(403));
	});
});

describe("saveFor", () => {
	it("needs themes.edit: a moderator gets 403, an admin succeeds", async () => {
		const { t, selfId, row } = await setup();
		const args = { secret, player_id: selfId, theme: "{}", hue: 50, copyable: false };
		await expect(t.mutation(api.themes.saveFor, { ...args, actor_osu_id: MOD })).rejects.toEqual(
			status(403)
		);
		expect(await row(selfId)).toBeNull();

		await t.mutation(api.themes.saveFor, { ...args, actor_osu_id: ADMIN });
		expect(await row(selfId)).toMatchObject({ theme: "{}", updated_by: ADMIN });
	});

	it("keeps copied_from for the same theme and clears it for a new one", async () => {
		const { t, selfId, sourceId, row } = await setup();
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		const args = { secret, actor_osu_id: ADMIN, player_id: selfId, hue: 5, copyable: true };
		await t.mutation(api.themes.saveFor, { ...args, theme: '{"source":true}' });
		expect((await row(selfId))?.copied_from).toBe(sourceId);

		await t.mutation(api.themes.saveFor, { ...args, theme: "{}" });
		expect((await row(selfId))?.copied_from).toBeUndefined();
	});
});

describe("staff edits on a deleted player", () => {
	it("fail 404 and change nothing", async () => {
		const { t, sourceId, row, hue } = await setup();
		await t.run((ctx) => ctx.db.patch(sourceId, { deleted_at: 1, deleted_by: OWNER }));
		await expect(
			t.mutation(api.themes.saveFor, {
				secret,
				actor_osu_id: ADMIN,
				player_id: sourceId,
				theme: "{}",
				hue: 50,
				copyable: false
			})
		).rejects.toEqual(status(404));
		await expect(
			t.mutation(api.themes.removeFor, { secret, actor_osu_id: ADMIN, player_id: sourceId })
		).rejects.toEqual(status(404));
		expect((await row(sourceId))?.theme).toBe('{"source":true}');
		expect(await hue(sourceId)).toBe(200);
	});
});

describe("removeOwn", () => {
	it("deletes the row", async () => {
		const { t, sourceId, row } = await setup();
		await t.mutation(api.themes.removeOwn, { secret, actor_osu_id: SOURCE });
		expect(await row(sourceId)).toBeNull();
	});
});

describe("setPreferences", () => {
	const user = (t: Awaited<ReturnType<typeof setup>>["t"]) =>
		t.query(api.auth.getUser, { secret, osu_id: SELF });

	it("clears replace_others when the site theme is turned off", async () => {
		const { t } = await setup();
		await t.mutation(api.auth.setPreferences, {
			secret,
			actor_osu_id: SELF,
			replace_others: true
		});
		expect((await user(t))?.replace_others).toBe(true);

		await t.mutation(api.auth.setPreferences, {
			secret,
			actor_osu_id: SELF,
			use_my_color: false
		});
		expect(await user(t)).toMatchObject({ site_hue_off: true, replace_others: false });
	});

	it("refuses replace_others while the site theme is off", async () => {
		const { t } = await setup();
		await t.mutation(api.auth.setPreferences, {
			secret,
			actor_osu_id: SELF,
			use_my_color: false
		});
		await expect(
			t.mutation(api.auth.setPreferences, { secret, actor_osu_id: SELF, replace_others: true })
		).rejects.toEqual(status(400));
	});
});

describe("player page theme", () => {
	it("get returns the theme, and no copied_from_name when the source is hidden", async () => {
		const { t } = await setup();
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		expect((await t.query(api.players.get, { osu_id: SELF }))?.theme).toEqual({
			json: '{"source":true}',
			copyable: false,
			copied_from_name: "source",
			copied_from_osu_id: SOURCE
		});

		await t.run(async (ctx) => {
			const source = await ctx.db
				.query("players")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", SOURCE))
				.unique();
			await ctx.db.patch(source!._id, { disabled_at: 1 });
		});
		const hidden = (await t.query(api.players.get, { osu_id: SELF }))?.theme;
		expect([hidden?.copied_from_name, hidden?.copied_from_osu_id]).toEqual([null, null]);
	});

	it("get returns null theme when the player has none", async () => {
		const { t } = await setup();
		expect((await t.query(api.players.get, { osu_id: SELF }))?.theme).toBeNull();
	});
});

describe("intensity with a theme", () => {
	const save = (t: Awaited<ReturnType<typeof setup>>["t"], extra: { chroma_scale?: number }) =>
		t.mutation(api.themes.saveOwn, {
			secret,
			actor_osu_id: SELF,
			theme: '{"mine":true}',
			hue: 10,
			copyable: false,
			...extra
		});
	const scale = (t: Awaited<ReturnType<typeof setup>>["t"], id: Id<"players">) =>
		t.run(async (ctx) => (await ctx.db.get(id))?.chroma_scale ?? "unset");

	it("saveOwn stores chroma_scale when given", async () => {
		const { t, selfId } = await setup();
		await save(t, { chroma_scale: 0.5 });
		expect(await scale(t, selfId)).toBe(0.5);
		await save(t, {});
		expect(await scale(t, selfId)).toBe(0.5);
	});

	it("saveOwn rejects chroma_scale outside 0–4.4", async () => {
		const { t } = await setup();
		await expect(save(t, { chroma_scale: 4.5 })).rejects.toEqual(status(400));
	});

	it("copy carries the source's chroma_scale", async () => {
		const { t, selfId, sourceId } = await setup();
		await t.run((ctx) => ctx.db.patch(sourceId, { chroma_scale: 0.4 }));
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		expect(await scale(t, selfId)).toBe(0.4);

		await t.run((ctx) => ctx.db.patch(sourceId, { chroma_scale: undefined }));
		await t.mutation(api.themes.copy, { secret, actor_osu_id: SELF, from_osu_id: SOURCE });
		expect(await scale(t, selfId)).toBe("unset");
	});

	it("resetThemedIntensity resets only themed players", async () => {
		const { t } = await setup();
		const ids = await t.run(async (ctx) => {
			const mk = async (osu_id: number, chroma_scale: number, themed: boolean) => {
				const id = await ctx.db.insert("players", { name: `p${osu_id}`, osu_id, chroma_scale });
				if (themed)
					await ctx.db.insert("playerThemes", {
						player_id: id,
						theme: "{}",
						copyable: false,
						updated_at: 1,
						updated_by: osu_id
					});
				return id;
			};
			return [await mk(10, 0.5, true), await mk(11, 1, true), await mk(12, 0.5, false)];
		});
		const all = () => Promise.all(ids.map((id) => scale(t, id)));

		const run = (dry: boolean) => t.mutation(internal.migrations.resetThemedIntensity, { dry });

		expect(await run(true)).toEqual({ dry: true, changed: 1 });
		expect(await all()).toEqual([0.5, 1, 0.5]);
		expect(await run(false)).toEqual({ dry: false, changed: 1 });
		expect(await all()).toEqual(["unset", 1, 0.5]);
	});
});
