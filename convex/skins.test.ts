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

const base = { name: "skin", download_url: "https://example.com/s.osk" };

async function setup(preview_images: string[], preview_hashes?: string[]) {
	const t = convexTest(schema, modules);
	const id = await t.run((ctx) =>
		ctx.db.insert("skins", { ...base, preview_images, preview_hashes })
	);
	const skin = () => t.run((ctx) => ctx.db.get(id));
	const save = (fields: { preview_images: string[]; preview_hashes?: string[] }) =>
		t.mutation(api.skins.upsert, { secret, actor_osu_id: OWNER, id, ...base, ...fields });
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
