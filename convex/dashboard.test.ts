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
		const addSkin = (name: string, deleted_at?: number) =>
			ctx.db.insert("skins", { name, sources: [], preview_images: [], deleted_at });
		const first = await addSkin("first");
		const second = await addSkin("second");
		const deletedSkin = await addSkin("deleted skin", 1);

		const live = await ctx.db.insert("players", {
			name: "live",
			osu_id: 1,
			bio: "[b]hi[/b]",
			previous_usernames: ["old name"],
			setup: { mouse: { model: "G Pro" } }
		});
		await ctx.db.insert("playerDescriptions", { player_id: live, text: "About live" });
		const hidden = await ctx.db.insert("players", { name: "hidden", osu_id: 2, disabled_at: 1 });
		const deleted = await ctx.db.insert("players", { name: "deleted", osu_id: 3, deleted_at: 1 });
		const notMoved = await ctx.db.insert("players", {
			name: "not moved",
			osu_id: 4,
			description: "Old About"
		});

		// Saved out of order: the page's order is by position.
		const link = (
			player_id: typeof live,
			skin_id: typeof first,
			position: number,
			hidden = false
		) => ctx.db.insert("playerSkins", { player_id, skin_id, position, hidden });
		await link(live, first, 1);
		await link(live, second, 0, true);
		await link(live, deletedSkin, 2);
		await link(hidden, first, 0);
		await link(deleted, first, 0);
		return { first, second, deletedSkin, live, hidden, deleted, notMoved };
	});
	return { t, ids };
}

const names = (items: { name: string }[]) => items.map((i) => i.name).sort();

describe("dashboard.lists", () => {
	it("leaves out the About text, old field included", async () => {
		const { t } = await setup();
		const { players } = await t.query(api.dashboard.lists, { secret });
		expect(players.every((p) => !("description" in p))).toBe(true);
		// the has:bio filter needs it
		expect(players.find((p) => p.name === "live")?.bio).toBe("[b]hi[/b]");
	});

	it("gives a skin only what the dashboard shows of its players", async () => {
		const { t } = await setup();
		const { skins } = await t.query(api.dashboard.lists, { secret });
		const player = skins.find((s) => s.name === "first")!.players.find((p) => p.name === "live")!;
		expect(Object.keys(player).sort()).toEqual([
			"_id",
			"hidden",
			"name",
			"position",
			"previous_usernames"
		]);
	});

	it("keeps hidden players, but not deleted players or skins", async () => {
		const { t } = await setup();
		const { players, skins } = await t.query(api.dashboard.lists, { secret });
		expect(names(players)).toEqual(["hidden", "live", "not moved"]);
		expect(names(skins)).toEqual(["first", "second"]);
		expect(names(skins.find((s) => s.name === "first")!.players)).toEqual(["hidden", "live"]);
	});

	it("needs the server's secret", async () => {
		const { t } = await setup();
		await expect(t.query(api.dashboard.lists, { secret: "wrong" })).rejects.toThrow(
			"errors.access.server_secret"
		);
	});
});

describe("dashboard.player", () => {
	it("comes with the About text and every live skin, in order, hidden ones marked", async () => {
		const { t, ids } = await setup();
		const found = await t.query(api.dashboard.player, { secret, id: ids.live });
		expect(found?.player).toMatchObject({ name: "live", description: "About live" });
		expect(found?.skins.map((s) => [s.skin.name, s.position, s.hidden])).toEqual([
			["second", 0, true],
			["first", 1, false]
		]);
	});

	it("still finds an About text that hasn't moved to its own table", async () => {
		const { t, ids } = await setup();
		const found = await t.query(api.dashboard.player, { secret, id: ids.notMoved });
		expect(found?.player.description).toBe("Old About");
	});

	it("opens a player who hid their page", async () => {
		const { t, ids } = await setup();
		const found = await t.query(api.dashboard.player, { secret, id: ids.hidden });
		expect(found?.player.name).toBe("hidden");
	});

	it("gives null for a deleted, unknown or malformed id", async () => {
		const { t, ids } = await setup();
		for (const id of [ids.deleted, ids.first, "nope"])
			expect(await t.query(api.dashboard.player, { secret, id })).toBeNull();
	});
});

describe("dashboard.skin", () => {
	it("comes with its live players, hidden ones included", async () => {
		const { t, ids } = await setup();
		const found = await t.query(api.dashboard.skin, { secret, id: ids.first });
		expect(found?.name).toBe("first");
		expect(names(found!.players)).toEqual(["hidden", "live"]);
		expect(found!.players.every((p) => !("setup" in p))).toBe(true);
	});

	it("gives null for a deleted, unknown or malformed id", async () => {
		const { t, ids } = await setup();
		for (const id of [ids.deletedSkin, ids.live, "nope"])
			expect(await t.query(api.dashboard.skin, { secret, id })).toBeNull();
	});
});
