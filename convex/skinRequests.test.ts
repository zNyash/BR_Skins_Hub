// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const SELF = 3;
const STRANGER = 4;
const GONE = 5;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		const playerId = await ctx.db.insert("players", { name: "self", osu_id: SELF });
		await ctx.db.insert("players", {
			name: "gone",
			osu_id: GONE,
			deleted_at: Date.now(),
			deleted_by: OWNER
		});
		return { playerId };
	});
	return { t, ...ids };
}

const forbidden = expect.objectContaining({ data: expect.objectContaining({ status: 403 }) });
const conflict = expect.objectContaining({ data: expect.objectContaining({ status: 409 }) });
const notFound = expect.objectContaining({ data: expect.objectContaining({ status: 404 }) });

const images = (n: number) => ({
	gameplay_1: `https://u.test/${n}-g1.webp`,
	song_select: `https://u.test/${n}-ss.webp`,
	mods: `https://u.test/${n}-m.webp`
});
const request = (actor: number, n = 0) => ({
	secret,
	actor_osu_id: actor,
	name: `Skin ${n}`,
	download_url: "https://example.com/s.osk",
	images: images(n)
});

describe("create", () => {
	it("stores the request with the player id", async () => {
		const { t, playerId } = await setup();
		const id = await t.mutation(api.skinRequests.create, request(SELF));
		const row = await t.run((ctx) => ctx.db.get(id));
		expect(row).toMatchObject({ player_id: playerId, name: "Skin 0" });
	});

	it("rejects a player without a profile", async () => {
		const { t } = await setup();
		await expect(t.mutation(api.skinRequests.create, request(STRANGER))).rejects.toEqual(forbidden);
	});

	it("rejects a soft-deleted player", async () => {
		const { t } = await setup();
		await expect(t.mutation(api.skinRequests.create, request(GONE))).rejects.toEqual(forbidden);
	});

	it("rejects the 4th pending request", async () => {
		const { t } = await setup();
		for (const n of [1, 2, 3]) await t.mutation(api.skinRequests.create, request(SELF, n));
		await expect(t.mutation(api.skinRequests.create, request(SELF, 4))).rejects.toEqual(conflict);
	});
});

describe("cancel", () => {
	it("deletes the row and returns every image url", async () => {
		const { t } = await setup();
		const id = await t.mutation(api.skinRequests.create, request(SELF, 1));
		const urls = await t.mutation(api.skinRequests.cancel, {
			secret,
			actor_osu_id: SELF,
			id
		});
		expect(urls.sort()).toEqual(Object.values(images(1)).sort());
		expect(await t.run((ctx) => ctx.db.get(id))).toBeNull();
	});

	it("is 404 for another player's request", async () => {
		const { t } = await setup();
		await t.run((ctx) => ctx.db.insert("players", { name: "other", osu_id: STRANGER }));
		const id = await t.mutation(api.skinRequests.create, request(SELF, 1));
		await expect(
			t.mutation(api.skinRequests.cancel, { secret, actor_osu_id: STRANGER, id })
		).rejects.toEqual(notFound);
		expect(await t.run((ctx) => ctx.db.get(id))).not.toBeNull();
	});
});

describe("mine", () => {
	it("returns only the player's requests, newest first", async () => {
		const { t } = await setup();
		await t.run((ctx) => ctx.db.insert("players", { name: "other", osu_id: STRANGER }));
		vi.useFakeTimers();
		vi.setSystemTime(1000);
		const first = await t.mutation(api.skinRequests.create, request(SELF, 1));
		vi.setSystemTime(2000);
		const second = await t.mutation(api.skinRequests.create, request(SELF, 2));
		await t.mutation(api.skinRequests.create, request(STRANGER, 3));
		vi.useRealTimers();
		const rows = await t.query(api.skinRequests.mine, { secret, actor_osu_id: SELF });
		expect(rows.map((r) => r._id)).toEqual([second, first]);
	});
});
