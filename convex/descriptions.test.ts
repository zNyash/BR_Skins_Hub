// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const SELF = 3;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

async function setup(legacy?: string) {
	const t = convexTest(schema, modules);
	const playerId = await t.run(async (ctx) => {
		const id = await ctx.db.insert("players", {
			name: "self",
			osu_id: SELF,
			setup: { main_input: "tablet" },
			...(legacy !== undefined && { description: legacy })
		});
		await ctx.db.insert("authUsers", { osu_id: SELF, username: "self" });
		return id;
	});
	const row = () => t.run((ctx) => ctx.db.get(playerId));
	const page = () => t.query(api.players.get, { osu_id: SELF });
	return { t, playerId, row, page };
}

const self = { secret, actor_osu_id: SELF };

// The lists read every player row, so the long description lives in its own table.
describe("player descriptions", () => {
	it("saves the player's description off the player row and shows it on the page", async () => {
		const { t, row, page } = await setup();
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "about me" });
		expect((await row())?.description).toBeUndefined();
		expect((await page())?.description).toBe("about me");
		expect((await t.query(api.players.getOwn, self))?.description).toBe("about me");
	});

	it("leaves the dates alone when the description didn't change", async () => {
		const { t, row } = await setup();
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "same" });
		const first = (await row())?.edited_at;
		await new Promise((r) => setTimeout(r, 5));
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "same" });
		expect((await row())?.edited_at).toBe(first);
	});

	it("clears the description when it's emptied", async () => {
		const { t, page } = await setup();
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "x" });
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "" });
		expect((await page())?.description ?? "").toBe("");
		expect(await t.run((ctx) => ctx.db.query("playerDescriptions").collect())).toHaveLength(0);
	});

	it("lets staff edit it, and gives it to the dashboard list", async () => {
		const { t, playerId, row } = await setup();
		await t.mutation(api.players.update, {
			secret,
			actor_osu_id: OWNER,
			id: playerId,
			description: "by staff",
			skins: []
		});
		expect((await row())?.description).toBeUndefined();
		const listed = await t.query(api.players.listForStaff, { secret });
		expect(listed.find((p) => p._id === playerId)?.description).toBe("by staff");
	});

	it("still shows a description that hasn't moved yet, and moves it on the next save", async () => {
		const { t, row, page } = await setup("old text");
		expect((await page())?.description).toBe("old text");
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "new text" });
		expect((await row())?.description).toBeUndefined();
		expect((await page())?.description).toBe("new text");
	});

	it("moves every old description with the migration, and a dry run changes nothing", async () => {
		const { t, row, page } = await setup("old text");
		expect(await t.mutation(internal.migrations.moveDescriptions, { dry: true })).toEqual({
			dry: true,
			players: 1
		});
		expect((await row())?.description).toBe("old text");

		await t.mutation(internal.migrations.moveDescriptions, { dry: false });
		expect((await row())?.description).toBeUndefined();
		expect((await page())?.description).toBe("old text");
	});

	it("is deleted with the player for good", async () => {
		const { t, playerId } = await setup();
		await t.mutation(api.players.updateOwnProfile, { ...self, description: "bye" });
		await t.run((ctx) => ctx.db.patch(playerId, { deleted_at: 1, deleted_by: OWNER }));
		await t.mutation(api.deleted.purge, {
			secret,
			actor_osu_id: OWNER,
			table: "players",
			id: playerId
		});
		expect(await t.run((ctx) => ctx.db.query("playerDescriptions").collect())).toHaveLength(0);
	});
});
