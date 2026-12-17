// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });

const OSU = 11415687;
const skin = (name: string, original: string) => ({
	osu_id: OSU,
	name,
	author: "Kurumiw",
	sources: [{ url: "https://drive.google.com/uc?export=download&id=ours" }, { url: original }],
	preview_images: []
});

async function setup() {
	const t = convexTest(schema, modules);
	const playerId = await t.run((ctx) => ctx.db.insert("players", { name: "Kurumiw", osu_id: OSU }));
	const rows = () =>
		t.run((ctx) =>
			ctx.db
				.query("playerSkins")
				.withIndex("by_player", (q) => q.eq("player_id", playerId))
				.collect()
		);
	return { t, rows };
}

describe("importSkins.createOne", () => {
	it("creates the skin and puts it last on the player's list", async () => {
		const { t, rows } = await setup();
		const a = await t.mutation(internal.importSkins.createOne, skin("a", "https://m.test/a"));
		const b = await t.mutation(internal.importSkins.createOne, skin("b", "https://m.test/b"));
		expect(a.created && b.created).toBe(true);
		const list = await rows();
		expect(list.map((r) => [r.skin_id, r.position])).toEqual([
			[a.id, 0],
			[b.id, 1]
		]);
	});

	it("skips a skin it already created, so a rerun adds nothing", async () => {
		const { t, rows } = await setup();
		// The original Drive share link is stored in its direct form, and still matches.
		const share = "https://drive.google.com/file/d/theirs/view?usp=sharing";
		const first = await t.mutation(internal.importSkins.createOne, skin("a", share));
		const again = await t.mutation(internal.importSkins.createOne, skin("a", share));
		expect(again).toEqual({ id: first.id, created: false });
		expect(await rows()).toHaveLength(1);
	});

	it("stops on a name another skin already has", async () => {
		const { t } = await setup();
		await t.run((ctx) =>
			ctx.db.insert("skins", {
				name: "a",
				preview_images: [],
				sources: [{ url: "https://x.test" }]
			})
		);
		await expect(
			t.mutation(internal.importSkins.createOne, skin("a", "https://m.test/a"))
		).rejects.toThrow("name taken: a");
	});

	it("needs the player to exist", async () => {
		const t = convexTest(schema, modules);
		await expect(
			t.mutation(internal.importSkins.createOne, skin("a", "https://m.test/a"))
		).rejects.toThrow();
	});
});
