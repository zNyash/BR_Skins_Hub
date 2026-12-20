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
