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
const ADMIN = 2;
const SELF = 3;
const STRANGER = 4;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const playerId = await ctx.db.insert("players", { name: "self", osu_id: SELF });
		const skinId = await ctx.db.insert("skins", {
			name: "skin",
			download_url: "https://example.com/s.osk",
			preview_images: []
		});
		const otherSkinId = await ctx.db.insert("skins", {
			name: "other",
			download_url: "https://example.com/o.osk",
			preview_images: []
		});
		await ctx.db.insert("playerSkins", { player_id: playerId, skin_id: skinId, position: 0 });
		await ctx.db.insert("authUsers", { osu_id: SELF, username: "self" });
		await ctx.db.insert("authUsers", { osu_id: STRANGER, username: "stranger" });
		await ctx.db.insert("roles", { osu_id: ADMIN, role: "admin", added_by: OWNER });
		return { playerId, skinId, otherSkinId };
	});
	const player = () => t.run((ctx) => ctx.db.get(ids.playerId));
	return { t, ...ids, player };
}

const forbidden = expect.objectContaining({ data: expect.objectContaining({ status: 403 }) });

describe("updateSetup", () => {
	it.each([
		["the player themself", SELF],
		["an admin", ADMIN],
		["the owner", OWNER]
	])("lets %s edit the setup", async (_who, actor) => {
		const { t, playerId, player } = await setup();
		await t.mutation(api.players.updateSetup, {
			secret,
			actor_osu_id: actor,
			id: playerId,
			main_input: "tablet"
		});
		expect((await player())?.setup?.main_input).toBe("tablet");
	});

	it("refuses anyone else", async () => {
		const { t, playerId, player } = await setup();
		await expect(
			t.mutation(api.players.updateSetup, {
				secret,
				actor_osu_id: STRANGER,
				id: playerId,
				main_input: "tablet"
			})
		).rejects.toThrow(forbidden);
		expect((await player())?.setup).toBeUndefined();
	});

	it("only bumps edited_at for the player's own edits", async () => {
		const { t, playerId, player } = await setup();
		await t.mutation(api.players.updateSetup, {
			secret,
			actor_osu_id: ADMIN,
			id: playerId,
			main_input: "mouse"
		});
		expect((await player())?.edited_at).toBeUndefined();
		await t.mutation(api.players.updateSetup, {
			secret,
			actor_osu_id: SELF,
			id: playerId,
			main_input: "tablet"
		});
		expect((await player())?.edited_at).toBeTypeOf("number");
	});
});

describe("updateSkin", () => {
	it("lets the player or an admin flag their skin, nobody else", async () => {
		const { t, playerId, skinId } = await setup();
		const flag = (actor: number, hidden: boolean) =>
			t.mutation(api.players.updateSkin, {
				secret,
				actor_osu_id: actor,
				id: playerId,
				skin_id: skinId,
				hidden
			});
		await flag(SELF, true);
		await flag(ADMIN, false);
		await expect(flag(STRANGER, true)).rejects.toThrow(forbidden);
		const relation = await t.run((ctx) => ctx.db.query("playerSkins").first());
		expect(relation?.hidden).toBeFalsy();
	});
});

describe("writes to a deleted player", () => {
	it("are refused, staff edits and the player's own setup alike", async () => {
		const { t, playerId } = await setup();
		await t.run((ctx) => ctx.db.patch(playerId, { deleted_at: 1, deleted_by: OWNER }));
		const notFound = expect.objectContaining({ data: expect.objectContaining({ status: 404 }) });
		await expect(
			t.mutation(api.players.updateSetup, {
				secret,
				actor_osu_id: OWNER,
				id: playerId,
				main_input: "tablet"
			})
		).rejects.toThrow(notFound);
		await expect(t.mutation(api.players.incrementViews, { secret, id: playerId })).rejects.toThrow(
			notFound
		);
	});
});

describe("updateOwnProfile", () => {
	it("edits the actor's own player", async () => {
		const { t, player } = await setup();
		await t.mutation(api.players.updateOwnProfile, { secret, actor_osu_id: SELF, bio: "hi" });
		expect((await player())?.bio).toBe("hi");
	});

	it("works for a page made after the player logged in", async () => {
		const { t } = await setup();
		const id = await t.run((ctx) => ctx.db.insert("players", { name: "new", osu_id: STRANGER }));
		await t.mutation(api.players.updateOwnProfile, { secret, actor_osu_id: STRANGER, bio: "hi" });
		expect((await t.run((ctx) => ctx.db.get(id)))?.bio).toBe("hi");
	});

	it("refuses an account whose player was deleted", async () => {
		const { t, playerId } = await setup();
		await t.run((ctx) => ctx.db.patch(playerId, { deleted_at: 1, deleted_by: OWNER }));
		await expect(
			t.mutation(api.players.updateOwnProfile, { secret, actor_osu_id: SELF, bio: "x" })
		).rejects.toThrow(forbidden);
	});

	it("refuses an account with no player, even staff", async () => {
		const { t } = await setup();
		for (const actor of [STRANGER, ADMIN]) {
			await expect(
				t.mutation(api.players.updateOwnProfile, { secret, actor_osu_id: actor, bio: "x" })
			).rejects.toThrow(forbidden);
		}
	});
});

describe("addOwnSkin", () => {
	const rows = (t: Awaited<ReturnType<typeof setup>>["t"]) =>
		t.run((ctx) => ctx.db.query("playerSkins").collect());

	it("adds a live skin at the end of the list", async () => {
		const { t, otherSkinId, skinId, player } = await setup();
		await t.mutation(api.players.addOwnSkin, {
			secret,
			actor_osu_id: SELF,
			skin_id: otherSkinId
		});
		const all = await rows(t);
		const old = all.find((r) => r.skin_id === skinId)!;
		const added = all.find((r) => r.skin_id === otherSkinId)!;
		expect(added.position).toBeGreaterThan(old.position ?? -1);
		expect(added.main).toBeUndefined();
		expect(added.hidden).toBeUndefined();
		expect(added.mods).toBeUndefined();
		expect((await player())?.edited_at).toBeTypeOf("number");
	});

	// A third skin, newer than the setup's two, linked with no position like setSkinPlayers does.
	async function withUnpositioned(setupResult: Awaited<ReturnType<typeof setup>>) {
		const { t, playerId } = setupResult;
		await t.run(async (ctx) => {
			const newest = await ctx.db.insert("skins", {
				name: "newest",
				download_url: "https://example.com/n.osk",
				preview_images: []
			});
			await ctx.db.insert("playerSkins", { player_id: playerId, skin_id: newest });
		});
	}
	const shownNames = async (t: Awaited<ReturnType<typeof setup>>["t"]) =>
		(await t.query(api.players.get, { osu_id: SELF }))?.skins.map((s) => s.name);

	it("puts the skin last when no row has a position", async () => {
		const s = await setup();
		await s.t.run(async (ctx) => {
			const row = (await ctx.db.query("playerSkins").collect())[0];
			await ctx.db.replace(row._id, { player_id: row.player_id, skin_id: row.skin_id });
		});
		await withUnpositioned(s);
		expect(await shownNames(s.t)).toEqual(["newest", "skin"]);

		await s.t.mutation(api.players.addOwnSkin, {
			secret,
			actor_osu_id: SELF,
			skin_id: s.otherSkinId
		});
		expect(await shownNames(s.t)).toEqual(["newest", "skin", "other"]);
	});

	it("puts the skin last when only some rows have a position", async () => {
		const s = await setup();
		await withUnpositioned(s);
		expect(await shownNames(s.t)).toEqual(["skin", "newest"]);

		await s.t.mutation(api.players.addOwnSkin, {
			secret,
			actor_osu_id: SELF,
			skin_id: s.otherSkinId
		});
		expect(await shownNames(s.t)).toEqual(["skin", "newest", "other"]);
	});

	it("refuses a player with no profile", async () => {
		const { t, otherSkinId } = await setup();
		await expect(
			t.mutation(api.players.addOwnSkin, { secret, actor_osu_id: STRANGER, skin_id: otherSkinId })
		).rejects.toThrow(forbidden);
	});

	it("refuses a deleted skin", async () => {
		const { t, otherSkinId } = await setup();
		await t.run((ctx) => ctx.db.patch(otherSkinId, { deleted_at: 1, deleted_by: OWNER }));
		await expect(
			t.mutation(api.players.addOwnSkin, { secret, actor_osu_id: SELF, skin_id: otherSkinId })
		).rejects.toThrow(expect.objectContaining({ data: expect.objectContaining({ status: 404 }) }));
	});

	it("adding a skin already on the profile does nothing", async () => {
		const { t, skinId } = await setup();
		await t.mutation(api.players.addOwnSkin, { secret, actor_osu_id: SELF, skin_id: skinId });
		expect(await rows(t)).toHaveLength(1);
	});
});

describe("removeOwnSkin", () => {
	it("removes only the relation", async () => {
		const { t, skinId } = await setup();
		await t.mutation(api.players.removeOwnSkin, { secret, actor_osu_id: SELF, skin_id: skinId });
		expect(await t.run((ctx) => ctx.db.query("playerSkins").collect())).toHaveLength(0);
		expect(await t.run((ctx) => ctx.db.get(skinId))).not.toBeNull();
	});

	it("removing a skin not on the profile is 404", async () => {
		const { t, otherSkinId } = await setup();
		await expect(
			t.mutation(api.players.removeOwnSkin, { secret, actor_osu_id: SELF, skin_id: otherSkinId })
		).rejects.toThrow(expect.objectContaining({ data: expect.objectContaining({ status: 404 }) }));
	});
});

describe("hiding and deleting your own page", () => {
	const self = { secret, actor_osu_id: SELF };

	it("hides the page from everyone but its player, and shows it again", async () => {
		const { t } = await setup();
		await t.mutation(api.players.setOwnDisabled, { ...self, disabled: true });
		expect(await t.query(api.players.get, { osu_id: SELF })).toBeNull();
		const own = await t.query(api.players.getOwn, self);
		expect(own?.disabled_at).toBeTypeOf("number");
		expect(own?.skins).toHaveLength(1);

		await t.mutation(api.players.setOwnDisabled, { ...self, disabled: false });
		expect(await t.query(api.players.get, { osu_id: SELF })).not.toBeNull();
	});

	it("deletes the page only when the typed name matches", async () => {
		const { t, player } = await setup();
		await expect(
			t.mutation(api.players.deleteOwn, { ...self, username: "someone else" })
		).rejects.toThrow(/username_mismatch/);
		expect((await player())?.deleted_at).toBeUndefined();

		await t.mutation(api.players.deleteOwn, { ...self, username: " SELF " });
		const row = await player();
		expect(row).toMatchObject({ deleted_by: SELF, deleted_self: true });
		expect(row?.deleted_at).toBeTypeOf("number");
		expect(await t.query(api.players.getOwn, self)).toBeNull();
	});

	it("refuses an account with no page", async () => {
		const { t } = await setup();
		const stranger = { secret, actor_osu_id: STRANGER };
		await expect(
			t.mutation(api.players.setOwnDisabled, { ...stranger, disabled: true })
		).rejects.toThrow(/no_own_page/);
		await expect(
			t.mutation(api.players.deleteOwn, { ...stranger, username: "stranger" })
		).rejects.toThrow(/no_own_page/);
	});
});
