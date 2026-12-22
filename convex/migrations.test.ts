// @vitest-environment edge-runtime
import { readFileSync } from "node:fs";
import { convexTest } from "convex-test";
import { describe, expect, it, vi } from "vitest";
import { internal } from "./_generated/api";
import schema from "./schema";
import { parseThemeFile } from "../src/lib/theme/player-theme";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });

// Rows hold the theme alone, as the save routes store it; the fixture is an export file.
const file = readFileSync(
	new URL("../src/lib/theme/fixtures/gruvbox.json", import.meta.url),
	"utf8"
);
const v1 = JSON.stringify(JSON.parse(file).theme);

function upgraded(): string {
	const parsed = parseThemeFile(file);
	if (!parsed.ok) throw new Error(parsed.error);
	return JSON.stringify(parsed.file.theme);
}

describe("themesToV2", () => {
	it("upgrades version 1 rows, skips version 2 and lists rows that don't parse", async () => {
		const t = convexTest(schema, modules);
		const ids = await t.run(async (ctx) => {
			const row = async (name: string, osu_id: number, theme: string) => {
				const player_id = await ctx.db.insert("players", { name, osu_id, hue: 0 });
				return ctx.db.insert("playerThemes", {
					player_id,
					theme,
					copyable: false,
					updated_at: 1,
					updated_by: 9
				});
			};
			return {
				old: await row("old", 1, v1),
				bad: await row("bad", 2, "{bad"),
				done: await row("done", 3, upgraded())
			};
		});
		const dry = await t.mutation(internal.migrations.themesToV2, { dry: true });
		expect(dry).toMatchObject({ changed: 1, skipped: 1 });
		expect(dry.failed).toHaveLength(1);

		await t.mutation(internal.migrations.themesToV2, { dry: false });
		const rows = await t.run(async (ctx) => ({
			old: await ctx.db.get(ids.old),
			bad: await ctx.db.get(ids.bad)
		}));
		// The same version 2 theme the site's own parser makes from it.
		expect(rows.old!.theme).toBe(upgraded());
		expect(rows.old!.updated_at).toBe(1);
		expect(rows.bad!.theme).toBe("{bad");

		const again = await t.mutation(internal.migrations.themesToV2, { dry: true });
		expect(again).toMatchObject({ changed: 0, skipped: 2 });
	});
});

describe("rescaleIntensity", () => {
	it("keeps the look of players who set an intensity without a theme", async () => {
		const t = convexTest(schema, modules);
		const ids = await t.run(async (ctx) => {
			const mk = async (osu_id: number, chroma_scale: number | undefined, themed = false) => {
				const id = await ctx.db.insert("players", { name: `p${osu_id}`, osu_id, chroma_scale });
				if (themed)
					await ctx.db.insert("playerThemes", {
						player_id: id,
						theme: "{}",
						copyable: false,
						updated_at: 1,
						updated_by: osu_id
					});
				return id;
			};
			return [
				await mk(1, 0.5),
				await mk(2, 2),
				await mk(3, 1),
				await mk(4, undefined),
				await mk(5, 0),
				await mk(6, 0.5, true)
			];
		});
		const scales = () =>
			t.run(async (ctx) =>
				Promise.all(ids.map(async (id) => (await ctx.db.get(id))?.chroma_scale ?? "unset"))
			);
		const run = (dry: boolean) => t.mutation(internal.migrations.rescaleIntensity, { dry });

		expect(await run(true)).toEqual({ dry: true, changed: 2 });
		expect(await scales()).toEqual([0.5, 2, 1, "unset", 0, 0.5]);
		expect(await run(false)).toEqual({ dry: false, changed: 2 });
		expect(await scales()).toEqual([1.1, 4.4, 1, "unset", 0, 0.5]);
	});
});
