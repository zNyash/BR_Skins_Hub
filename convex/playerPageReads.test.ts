// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { get } from "./players";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });

type Page = { skins: { others: { osu_id: number }[] }[] };
// The registered query keeps its handler here; calling it lets the test count its reads.
const playerPage = (get as unknown as { _handler: (ctx: unknown, args: object) => Promise<Page> })
	._handler;

describe("players.get", () => {
	it("reads each other user of the skins once", async () => {
		const t = convexTest(schema, modules);
		await t.run(async (ctx) => {
			const players = [];
			for (let osu_id = 1; osu_id <= 10; osu_id++) {
				players.push(await ctx.db.insert("players", { name: `p${osu_id}`, osu_id }));
			}
			for (let i = 0; i < 10; i++) {
				const skin_id = await ctx.db.insert("skins", {
					name: `skin ${i}`,
					sources: [],
					preview_images: []
				});
				for (const player_id of players) {
					await ctx.db.insert("playerSkins", { player_id, skin_id, position: i });
				}
			}
		});

		const { page, reads } = await t.run(async (ctx) => {
			const reads = vi.fn((id: Parameters<typeof ctx.db.get>[0]) => ctx.db.get(id));
			const db = { get: reads, query: ctx.db.query.bind(ctx.db) };
			const page = await playerPage({ ...ctx, db }, { osu_id: 1 });
			return { page, reads: reads.mock.calls.length };
		});

		expect(page.skins).toHaveLength(10);
		for (const skin of page.skins) {
			expect(skin.others.map((p) => p.osu_id)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10]);
		}
		// The 10 skins and the 9 other players.
		expect(reads).toBe(19);
	});
});
