// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

const base = { name: "skin", sources: [{ url: "https://example.com/s.osk" }] };

async function setup(preview_images: string[], preview_hashes?: string[]) {
	const t = convexTest(schema, modules);
	const id = await t.run((ctx) =>
		ctx.db.insert("skins", { ...base, preview_images, preview_hashes })
	);
	const skin = () => t.run((ctx) => ctx.db.get(id));
	const save = (fields: {
		preview_images: string[];
		preview_hashes?: string[];
		sources?: { url: string }[];
		extras?: { url: string };
	}) => t.mutation(api.skins.upsert, { secret, actor_osu_id: OWNER, id, ...base, ...fields });
	return { t, id, skin, save };
}

describe("upsert keeps each hash with its image", () => {
	it("through a reorder that sends no hashes", async () => {
		const { skin, save } = await setup(["a", "b"], ["ha", "hb"]);
		await save({ preview_images: ["b", "a"] });
		expect((await skin())?.preview_hashes).toEqual(["hb", "ha"]);
	});
});

describe("writes to a deleted skin", () => {
	it("are refused, and a save can't attach a deleted player", async () => {
		const { t, id, save } = await setup(["a"]);
		const notFound = expect.objectContaining({ data: expect.objectContaining({ status: 404 }) });
		const gone = await t.run((ctx) =>
			ctx.db.insert("players", { name: "gone", osu_id: 9, deleted_at: 1, deleted_by: OWNER })
		);
		await expect(
			t.mutation(api.skins.upsert, {
				secret,
				actor_osu_id: OWNER,
				id,
				...base,
				preview_images: ["a"],
				player_ids: [gone]
			})
		).rejects.toThrow(notFound);

		await t.run((ctx) => ctx.db.patch(id, { deleted_at: 1, deleted_by: OWNER }));
		await expect(save({ preview_images: ["a"] })).rejects.toThrow(notFound);
		await expect(t.mutation(api.skins.incrementDownloads, { secret, id })).rejects.toThrow(
			notFound
		);
	});
});

describe("setPreviewHashes", () => {
	it("fills hashes without bumping updated_at", async () => {
		const { t, id, skin } = await setup(["a", "b"]);
		const result = await t.mutation(internal.skins.setPreviewHashes, {
			skins: [{ id, preview_images: ["a", "b"], preview_hashes: ["ha", "hb"] }]
		});
		expect(result).toEqual({ updated: 1 });
		expect(await skin()).toMatchObject({ preview_hashes: ["ha", "hb"] });
		expect((await skin())?.updated_at).toBeUndefined();
	});

	it("ignores images the skin no longer has and keeps hashes it already had", async () => {
		const { t, id, skin } = await setup(["a", "c"], ["ha", ""]);
		await t.mutation(internal.skins.setPreviewHashes, {
			skins: [{ id, preview_images: ["a", "b", "c"], preview_hashes: ["other", "hb", "hc"] }]
		});
		expect((await skin())?.preview_hashes).toEqual(["ha", "hc"]);
	});
});

describe("download sources", () => {
	const bad = expect.objectContaining({
		data: expect.objectContaining({ status: 400, key: "errors.skin.bad_sources" })
	});

	it("are stored in order, Drive share links made direct", async () => {
		const t = convexTest(schema, modules);
		const id = await t.mutation(api.skins.upsert, {
			secret,
			actor_osu_id: OWNER,
			name: "skin",
			preview_images: [],
			sources: [{ url: "https://drive.google.com/file/d/X/view" }, { url: "https://m.test/s" }]
		});
		const skin = await t.run((ctx) => ctx.db.get(id));
		expect(skin?.sources).toEqual([
			{ url: "https://drive.google.com/uc?export=download&id=X" },
			{ url: "https://m.test/s" }
		]);
	});

	it("keep their sizes through a reorder", async () => {
		const { t, id, skin, save } = await setup([]);
		await t.run((ctx) =>
			ctx.db.patch(id, {
				sources: [
					{ url: "https://a.test", size: 1 },
					{ url: "https://b.test", size: 2 }
				]
			})
		);
		await save({
			preview_images: [],
			sources: [{ url: "https://b.test" }, { url: "https://a.test" }]
		});
		expect((await skin())?.sources).toEqual([
			{ url: "https://b.test", size: 2 },
			{ url: "https://a.test", size: 1 }
		]);
	});

	it("must be 1 to 10", async () => {
		const { save } = await setup([]);
		await expect(save({ preview_images: [], sources: [] })).rejects.toThrow(bad);
		const many = Array.from({ length: 11 }, (_, i) => ({ url: `https://x.test/${i}` }));
		await expect(save({ preview_images: [], sources: many })).rejects.toThrow(bad);
	});

	it("downloadLinks lists every source of every skin, deleted ones too", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			await ctx.db.insert("skins", {
				name: "a",
				preview_images: [],
				sources: [{ url: "https://a.test/1" }, { url: "https://a.test/2" }]
			});
			await ctx.db.insert("skins", {
				name: "b",
				preview_images: [],
				sources: [{ url: "https://b.test" }],
				deleted_at: 1,
				deleted_by: OWNER
			});
		});
		expect(await t.query(api.skins.downloadLinks, { secret })).toEqual([
			"https://a.test/1",
			"https://a.test/2",
			"https://b.test"
		]);
	});

	it("setSourceSizes fills the size of a matching link, also on an old single-link skin", async () => {
		const t = convexTest(schema, modules);
		const id = await t.run((ctx) =>
			ctx.db.insert("skins", { name: "old", preview_images: [], download_url: "https://a.test" })
		);
		await t.mutation(api.skins.setSourceSizes, {
			secret,
			id,
			sizes: [
				{ url: "https://a.test", size: 7 },
				{ url: "https://gone.test", size: 9 }
			]
		});
		const skin = await t.run((ctx) => ctx.db.get(id));
		expect(skin?.sources).toEqual([{ url: "https://a.test", size: 7 }]);
	});
});

describe("migrations.skinSources", () => {
	it("moves the single link into sources without touching updated_at", async () => {
		const t = convexTest(schema, modules);
		const id = await t.run((ctx) =>
			ctx.db.insert("skins", {
				name: "old",
				preview_images: [],
				download_url: "https://a.test",
				download_size: 3,
				updated_at: 5
			})
		);
		const skin = () => t.run((ctx) => ctx.db.get(id));

		expect(await t.mutation(internal.migrations.skinSources, { dry: true })).toMatchObject({
			changed: 1
		});
		expect((await skin())?.sources).toBeUndefined();

		await t.mutation(internal.migrations.skinSources, { dry: false });
		const after = await skin();
		expect(after?.sources).toEqual([{ url: "https://a.test", size: 3 }]);
		expect(after?.download_url).toBeUndefined();
		expect(after?.download_size).toBeUndefined();
		expect(after?.updated_at).toBe(5);
	});
});

describe("extras link", () => {
	it("is saved with its Drive link made direct, keeps its size, and clears when left out", async () => {
		const { t, id, skin, save } = await setup([]);
		const direct = "https://drive.google.com/uc?export=download&id=E";
		await save({ preview_images: [], extras: { url: "https://drive.google.com/file/d/E/view" } });
		expect((await skin())?.extras).toEqual({ url: direct });

		await t.mutation(api.skins.setSourceSizes, { secret, id, sizes: [{ url: direct, size: 4 }] });
		await save({ preview_images: [], extras: { url: direct } });
		expect((await skin())?.extras).toEqual({ url: direct, size: 4 });

		await save({ preview_images: [] });
		expect((await skin())?.extras).toBeUndefined();
	});

	it("counts as a download link, so its file is never trashed while in use", async () => {
		const t = convexTest(schema, modules);
		await t.run((ctx) =>
			ctx.db.insert("skins", {
				name: "a",
				preview_images: [],
				sources: [{ url: "https://a.test" }],
				extras: { url: "https://e.test" }
			})
		);
		expect(await t.query(api.skins.downloadLinks, { secret })).toEqual([
			"https://a.test",
			"https://e.test"
		]);
	});
});
