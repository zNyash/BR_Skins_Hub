// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import { MAX_UNSENT_UPLOADS } from "./lib/skinRequests";
import { DAY_MS, HOUR_MS } from "./lib/time";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const SELF = 3;
const STRANGER = 4;
const GONE = 5;

afterEach(() => {
	vi.useRealTimers();
});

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

type T = Awaited<ReturnType<typeof setup>>["t"];
const upload = (t: T, osu_id: number, url: string) =>
	t.mutation(api.skinRequests.recordUpload, { secret, osu_id, url });
/** Records the player's uploads for request n, then sends it. */
async function make(t: T, actor: number, n = 0) {
	for (const url of Object.values(images(n))) await upload(t, actor, url);
	return t.mutation(api.skinRequests.create, request(actor, n));
}

describe("create", () => {
	it("refuses a url with no upload row", async () => {
		const { t } = await setup();
		await expect(t.mutation(api.skinRequests.create, request(SELF))).rejects.toEqual(
			expect.objectContaining({ data: expect.objectContaining({ status: 400 }) })
		);
	});

	it("refuses a url uploaded by someone else", async () => {
		const { t } = await setup();
		for (const url of Object.values(images(0))) await upload(t, STRANGER, url);
		await expect(t.mutation(api.skinRequests.create, request(SELF))).rejects.toEqual(
			expect.objectContaining({ data: expect.objectContaining({ status: 400 }) })
		);
	});

	it("claims the upload rows", async () => {
		const { t } = await setup();
		await make(t, SELF);
		expect(await t.run((ctx) => ctx.db.query("requestUploads").collect())).toEqual([]);
	});

	it("rejects a soft-deleted player", async () => {
		const { t } = await setup();
		await expect(make(t, GONE)).rejects.toEqual(forbidden);
	});

	it.each([
		["name", { name: "x".repeat(101) }],
		["download_url", { download_url: `https://x.test/${"x".repeat(2048)}` }]
	])("refuses a too-long %s", async (_field, patch) => {
		const { t } = await setup();
		for (const url of Object.values(images(0))) await upload(t, SELF, url);
		await expect(
			t.mutation(api.skinRequests.create, { ...request(SELF), ...patch })
		).rejects.toEqual(expect.objectContaining({ data: expect.objectContaining({ status: 400 }) }));
	});

	it("rejects the 4th pending request", async () => {
		const { t } = await setup();
		for (const n of [1, 2, 3]) await make(t, SELF, n);
		await expect(make(t, SELF, 4)).rejects.toEqual(conflict);
	});
});

describe("cancel", () => {
	it("deletes the row and returns every image url", async () => {
		const { t } = await setup();
		const id = await make(t, SELF, 1);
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
		const id = await make(t, SELF, 1);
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
		const first = await make(t, SELF, 1);
		vi.setSystemTime(2000);
		const second = await make(t, SELF, 2);
		await make(t, STRANGER, 3);
		vi.useRealTimers();
		const rows = await t.query(api.skinRequests.mine, { secret, actor_osu_id: SELF });
		expect(rows.map((r) => r._id)).toEqual([second, first]);
	});
});

const MOD = 10;
const badRequest = expect.objectContaining({ data: expect.objectContaining({ status: 400 }) });

async function withMod() {
	const s = await setup();
	await s.t.run((ctx) =>
		ctx.db.insert("roles", { osu_id: MOD, role: "moderator", added_by: OWNER })
	);
	return s;
}

const staff = { secret, actor_osu_id: MOD };
const approveArgs = (id: string, preview_images: string[]) => ({
	...staff,
	id,
	name: "Approved Skin",
	sources: [{ url: "https://drive.test/s.osk" }],
	preview_images
});

describe("approve", () => {
	it("a moderator approves", async () => {
		const { t, playerId } = await withMod();
		const existing = await t.run((ctx) =>
			ctx.db.insert("skins", {
				name: "old",
				sources: [{ url: "https://x.test/o.osk" }],
				preview_images: [],
				updated_at: 1
			})
		);
		await t.run((ctx) =>
			ctx.db.insert("playerSkins", { player_id: playerId, skin_id: existing, position: 4 })
		);
		const id = await make(t, SELF, 1);
		const [g1, ss, m] = [images(1).gameplay_1, images(1).song_select, images(1).mods];
		const res = await t.mutation(api.skinRequests.approve, approveArgs(id, [g1, ss]));
		expect(res.unused_images).toEqual([m]);
		const skin = await t.run((ctx) => ctx.db.get(res.skin_id));
		expect(skin).toMatchObject({ name: "Approved Skin", preview_images: [g1, ss] });
		const rows = await t.run((ctx) =>
			ctx.db
				.query("playerSkins")
				.withIndex("by_player", (q) => q.eq("player_id", playerId))
				.collect()
		);
		const last = rows.reduce((a, b) => ((a.position ?? -1) > (b.position ?? -1) ? a : b));
		expect(last.skin_id).toBe(res.skin_id);
		const inbox = await t.run((ctx) => ctx.db.query("inbox").collect());
		expect(inbox).toMatchObject([
			{
				osu_id: SELF,
				kind: "skin_request_approved",
				skin_name: "Approved Skin",
				skin_id: res.skin_id
			}
		]);
		expect(await t.run((ctx) => ctx.db.get(id))).toBeNull();
	});

	it("a moderator still can't call skins.upsert", async () => {
		const { t } = await withMod();
		await expect(
			t.mutation(api.skins.upsert, {
				...staff,
				name: "x",
				sources: [{ url: "https://x.test/x.osk" }],
				preview_images: []
			})
		).rejects.toEqual(forbidden);
	});

	it("approving twice gives 404 and one skin", async () => {
		const { t } = await withMod();
		const id = await make(t, SELF, 1);
		await t.mutation(api.skinRequests.approve, approveArgs(id, []));
		await expect(t.mutation(api.skinRequests.approve, approveArgs(id, []))).rejects.toEqual(
			notFound
		);
		expect(await t.run((ctx) => ctx.db.query("skins").collect())).toHaveLength(1);
	});

	it("approving after the requester was soft-deleted gives 404 and keeps the request", async () => {
		const { t, playerId } = await withMod();
		const id = await make(t, SELF, 1);
		await t.run((ctx) => ctx.db.patch(playerId, { deleted_at: Date.now(), deleted_by: OWNER }));
		await expect(t.mutation(api.skinRequests.approve, approveArgs(id, []))).rejects.toEqual(
			notFound
		);
		expect(await t.run((ctx) => ctx.db.get(id as never))).not.toBeNull();
		expect(await t.run((ctx) => ctx.db.query("skins").collect())).toHaveLength(0);
	});

	it("refuses a preview image that isn't one of the request's and keeps the request", async () => {
		const { t } = await withMod();
		const id = await make(t, SELF, 1);
		await expect(
			t.mutation(api.skinRequests.approve, approveArgs(id, ["https://evil.test/x.webp"]))
		).rejects.toEqual(badRequest);
		expect(await t.run((ctx) => ctx.db.get(id))).not.toBeNull();
		expect(await t.run((ctx) => ctx.db.query("skins").collect())).toHaveLength(0);
	});

	it("puts the skin last on a profile whose rows have no position", async () => {
		const { t, playerId } = await withMod();
		await t.run(async (ctx) => {
			for (const name of ["older", "newer"]) {
				const skin = await ctx.db.insert("skins", {
					name,
					sources: [{ url: "https://x.test/o.osk" }],
					preview_images: []
				});
				await ctx.db.insert("playerSkins", { player_id: playerId, skin_id: skin });
			}
		});
		const id = await make(t, SELF, 1);
		await t.mutation(api.skinRequests.approve, approveArgs(id, []));
		const profile = await t.query(api.players.get, { osu_id: SELF });
		expect(profile?.skins.map((s) => s.name)).toEqual(["newer", "older", "Approved Skin"]);
	});

	it("a player can't approve", async () => {
		const { t } = await setup();
		const id = await make(t, SELF, 1);
		await expect(
			t.mutation(api.skinRequests.approve, { ...approveArgs(id, []), actor_osu_id: SELF })
		).rejects.toEqual(forbidden);
	});
});

describe("exists", () => {
	it("is true for a pending request and false once it's handled or for a bad id", async () => {
		const { t } = await withMod();
		const id = await make(t, SELF, 1);
		expect(await t.query(api.skinRequests.exists, { ...staff, id })).toBe(true);
		expect(await t.query(api.skinRequests.exists, { ...staff, id: "nope" })).toBe(false);
		await t.mutation(api.skinRequests.approve, approveArgs(id, []));
		expect(await t.query(api.skinRequests.exists, { ...staff, id })).toBe(false);
	});
});

describe("decline", () => {
	it("with a reason", async () => {
		const { t } = await withMod();
		const id = await make(t, SELF, 1);
		const urls = await t.mutation(api.skinRequests.decline, {
			...staff,
			id,
			reason: " too blurry "
		});
		expect(urls.sort()).toEqual(Object.values(images(1)).sort());
		const inbox = await t.run((ctx) => ctx.db.query("inbox").collect());
		expect(inbox).toMatchObject([
			{ osu_id: SELF, kind: "skin_request_declined", skin_name: "Skin 1", reason: "too blurry" }
		]);
		expect(await t.run((ctx) => ctx.db.get(id as never))).toBeNull();
	});
});

describe("pending", () => {
	it("is oldest first, hides a soft-deleted requester and includes the player", async () => {
		const { t, playerId } = await withMod();
		const otherId = await t.run((ctx) =>
			ctx.db.insert("players", { name: "other", osu_id: STRANGER })
		);
		vi.useFakeTimers();
		vi.setSystemTime(1000);
		const first = await make(t, SELF, 1);
		vi.setSystemTime(2000);
		await make(t, STRANGER, 2);
		vi.setSystemTime(3000);
		const third = await make(t, SELF, 3);
		vi.useRealTimers();
		await t.run((ctx) => ctx.db.patch(otherId, { deleted_at: Date.now(), deleted_by: OWNER }));
		const rows = await t.query(api.skinRequests.pending, staff);
		expect(rows.map((r) => r._id)).toEqual([first, third]);
		expect(rows[0].player).toEqual({ _id: playerId, name: "self", osu_id: SELF });
	});
});

describe("pendingCount", () => {
	it("counts pending requests of live players only", async () => {
		const { t } = await withMod();
		const otherId = await t.run((ctx) =>
			ctx.db.insert("players", { name: "other", osu_id: STRANGER })
		);
		await make(t, SELF, 1);
		await make(t, STRANGER, 2);
		await t.run((ctx) => ctx.db.patch(otherId, { deleted_at: Date.now(), deleted_by: OWNER }));
		expect(await t.query(api.skinRequests.pendingCount, staff)).toBe(1);
	});
});

describe("discardUploads", () => {
	it("returns only the actor's unclaimed urls and forgets them", async () => {
		const { t } = await setup();
		await upload(t, SELF, "https://u.test/mine");
		await upload(t, STRANGER, "https://u.test/theirs");
		const out = await t.mutation(api.skinRequests.discardUploads, {
			secret,
			actor_osu_id: SELF,
			urls: ["https://u.test/mine", "https://u.test/theirs", "https://u.test/unknown"]
		});
		expect(out).toEqual(["https://u.test/mine"]);
		const left = await t.run((ctx) => ctx.db.query("requestUploads").collect());
		expect(left.map((r) => r.url)).toEqual(["https://u.test/theirs"]);
	});
});

describe("upload limit", () => {
	const reserve = (t: T, osu_id: number, count: number) =>
		t.mutation(api.skinRequests.reserveUploads, { secret, osu_id, count });
	const tooMany = expect.objectContaining({ data: expect.objectContaining({ status: 429 }) });

	it("counts reserved and unsent screenshots together, per player", async () => {
		const { t } = await setup();
		await upload(t, SELF, "https://u.test/unsent");
		await reserve(t, SELF, MAX_UNSENT_UPLOADS - 1);
		await expect(reserve(t, SELF, 1)).rejects.toEqual(tooMany);
		await reserve(t, STRANGER, 1);
	});

	it("an upload takes its reservation, and sending the request frees the spots", async () => {
		const { t } = await setup();
		await reserve(t, SELF, 3);
		await make(t, SELF);
		await expect(reserve(t, SELF, MAX_UNSENT_UPLOADS)).resolves.toBeNull();
	});

	it("a reservation whose upload never came stops counting after an hour", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		const { t } = await setup();
		await reserve(t, SELF, MAX_UNSENT_UPLOADS);
		vi.setSystemTime(Date.now() + HOUR_MS + 1);
		await expect(reserve(t, SELF, 1)).resolves.toBeNull();
	});

	it("an unsent screenshot counts until it's cleaned up", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		const { t } = await setup();
		for (let i = 0; i < MAX_UNSENT_UPLOADS; i++) await upload(t, SELF, `https://u.test/${i}`);
		vi.setSystemTime(Date.now() + HOUR_MS + 1);
		await expect(reserve(t, SELF, 1)).rejects.toEqual(tooMany);
	});
});

describe("purgeUnsentUploads", () => {
	it("forgets day-old uploads and returns their files, keeping newer and sent ones", async () => {
		vi.useFakeTimers({ toFake: ["Date"] });
		const { t } = await setup();
		await make(t, SELF);
		await upload(t, SELF, "https://u.test/old");
		await t.mutation(api.skinRequests.reserveUploads, { secret, osu_id: SELF, count: 1 });
		vi.setSystemTime(Date.now() + DAY_MS + 1);
		await upload(t, STRANGER, "https://u.test/new");

		const urls = await t.mutation(api.skinRequests.purgeUnsentUploads, { secret });
		expect(urls).toEqual(["https://u.test/old"]);
		const left = await t.run((ctx) => ctx.db.query("requestUploads").collect());
		expect(left.map((row) => row.url)).toEqual(["https://u.test/new"]);
	});
});
