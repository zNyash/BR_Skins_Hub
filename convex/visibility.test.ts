// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
});

async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const skin = await ctx.db.insert("skins", {
			name: "skin",
			sources: [{ url: "https://example.com/s.osk" }],
			preview_images: []
		});
		const withSkin = await ctx.db.insert("players", { name: "with-skin", osu_id: 1 });
		const withSetup = await ctx.db.insert("players", {
			name: "with-setup",
			osu_id: 2,
			setup: { mouse: { model: "G Pro" } }
		});
		await ctx.db.insert("players", { name: "empty", osu_id: 3 });
		const hidden = await ctx.db.insert("players", { name: "hidden", osu_id: 4, disabled_at: 1 });
		const hiddenSkin = await ctx.db.insert("players", { name: "hidden-only-skin", osu_id: 5 });
		await ctx.db.insert("playerSkins", { player_id: withSkin, skin_id: skin, position: 0 });
		await ctx.db.insert("playerSkins", { player_id: hidden, skin_id: skin, position: 0 });
		await ctx.db.insert("playerSkins", {
			player_id: hiddenSkin,
			skin_id: skin,
			position: 0,
			hidden: true
		});
		return { skin, withSkin, withSetup, hidden };
	});
	return { t, ids };
}

describe("hidden and empty players", () => {
	it("players.get treats a disabled player as missing", async () => {
		const { t } = await setup();
		expect(await t.query(api.players.get, { osu_id: 4 })).toBeNull();
		expect(await t.query(api.players.get, { osu_id: 1 })).not.toBeNull();
	});

	it("the players list shows only pages with a visible skin or a setup", async () => {
		const { t } = await setup();
		const names = (await t.query(api.players.listWithSkinCounts, {})).map((p) => p.name);
		expect(names.sort()).toEqual(["with-setup", "with-skin"]);
	});

	it("the players list names a linked device as the catalog does", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			const live = await ctx.db.insert("devices", { name: "AULA HERO 68 HE", type: "keyboard" });
			const gone = await ctx.db.insert("devices", {
				name: "Old Mouse",
				type: "mouse",
				deleted_at: 1
			});
			await ctx.db.insert("players", {
				name: "linked",
				osu_id: 6,
				setup: {
					keyboard: { model: "aula hero 68 he", device_id: live },
					mouse: { model: "my mouse", device_id: gone }
				}
			});
		});
		const [player] = await t.query(api.players.listWithSkinCounts, {});
		expect(player.setup?.keyboard?.model).toBe("AULA HERO 68 HE");
		expect(player.setup?.mouse?.model).toBe("my mouse");
	});

	it("a disabled player with a setup stays off the players list", async () => {
		const { t, ids } = await setup();
		await t.run((ctx) => ctx.db.patch(ids.hidden, { setup: { mouse: { model: "G Pro" } } }));
		const listed = (await t.query(api.players.listWithSkinCounts, {})).map((p) => p.osu_id);
		expect(listed).not.toContain(4);
	});

	it("the dashboard's lists keep disabled players, with their skins", async () => {
		const { t } = await setup();
		const hidden = (await t.query(api.players.listForStaff, { secret })).find(
			(p) => p.osu_id === 4
		);
		expect(hidden?.disabled_at).toBe(1);
		const [skin] = await t.query(api.skins.listWithPlayersForStaff, { secret });
		expect(skin.players.map((p) => p.name)).toContain("hidden");
	});

	it("skin author links don't point at a disabled player", async () => {
		const { t, ids } = await setup();
		await t.run((ctx) => ctx.db.patch(ids.skin, { author: "hidden" }));
		const [links] = await t.query(api.skins.authorLinks, {});
		expect(JSON.stringify(links.parts)).not.toContain("/player/4");
		expect(links.parts.some((part) => "osu_id" in part && part.osu_id === 4)).toBe(false);
	});

	it("a disabled player isn't listed among a skin's players", async () => {
		const { t, ids } = await setup();
		const [listed] = await t.query(api.skins.listWithPlayers, {});
		expect(listed.players.map((p) => p.name)).not.toContain("hidden");
		const page = await t.query(api.skins.get, { id: ids.skin });
		expect(page?.players.map((p) => p.name)).not.toContain("hidden");
		expect(page?.players.map((p) => p.name)).toContain("with-skin");
	});
});
