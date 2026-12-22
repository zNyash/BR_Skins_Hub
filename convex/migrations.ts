import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { directDriveLink } from "./lib/links";
import { addDownloads, addViews } from "./lib/counters";
import { setDescription } from "./lib/descriptions";
import { sourcesOf } from "./lib/sources";
import { INTENSITY_RESCALE, clampIntensity } from "./lib/intensity";
import { upgradePlayerTheme } from "../src/lib/theme/upgrade";
import type { PlayerTheme as PlayerThemeV1 } from "../src/lib/theme/v1/model";

/**
 * One-off: rewrites Google Drive share links (`/file/d/<id>/view`) as direct downloads. Run with
 * `bunx convex run migrations:directDriveLinks '{"dry": true}'` to list the changes first.
 * `updated_at` is left alone: the skin's content didn't change.
 */
export const directDriveLinks = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		const changes = [];
		for (const skin of await ctx.db.query("skins").collect()) {
			if (skin.download_url === undefined) continue;
			const next = directDriveLink(skin.download_url);
			if (next === skin.download_url) continue;
			changes.push({ name: skin.name, from: skin.download_url, to: next });
			if (!dry) await ctx.db.patch(skin._id, { download_url: next });
		}
		return { dry, changed: changes.length, changes };
	}
});

/**
 * One-off: moves the counts still on players (`views`) and skins (`download_count`) into the
 * playerViews and skinDownloads tables. Safe to run while the site is up: until it runs, the
 * site adds the old field to the new count, and each move is one transaction.
 * `bunx convex run migrations:moveCounters '{"dry": true}'` lists what would move.
 */
export const moveCounters = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		let views = 0;
		let downloads = 0;
		for (const player of await ctx.db.query("players").collect()) {
			if (player.views === undefined) continue;
			views += 1;
			if (dry) continue;
			if (player.views > 0) await addViews(ctx, player._id, player.views);
			await ctx.db.patch(player._id, { views: undefined });
		}
		for (const skin of await ctx.db.query("skins").collect()) {
			if (skin.download_count === undefined) continue;
			downloads += 1;
			if (dry) continue;
			if (skin.download_count > 0) await addDownloads(ctx, skin._id, skin.download_count);
			await ctx.db.patch(skin._id, { download_count: undefined });
		}
		return { dry, players: views, skins: downloads };
	}
});

/**
 * One-off: moves the descriptions still on player rows into playerDescriptions, so the lists stop
 * reading them. Safe while the site is up: until it runs, pages read the old field.
 * `bunx convex run migrations:moveDescriptions '{"dry": true}'` counts what would move.
 */
export const moveDescriptions = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		let players = 0;
		for (const player of await ctx.db.query("players").collect()) {
			if (player.description === undefined) continue;
			players += 1;
			if (!dry) await setDescription(ctx, player, player.description);
		}
		return { dry, players };
	}
});

/**
 * One-off: moves each skin's single `download_url` (and its size) into `sources`. Deleted skins
 * too. `bunx convex run migrations:skinSources '{"dry": true}'` lists them first; `updated_at` stays.
 */
export const skinSources = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		const names = [];
		for (const skin of await ctx.db.query("skins").collect()) {
			if (skin.sources && skin.download_url === undefined && skin.download_size === undefined)
				continue;
			names.push(skin.name);
			if (!dry)
				await ctx.db.patch(skin._id, {
					sources: sourcesOf(skin),
					download_url: undefined,
					download_size: undefined
				});
		}
		return { dry, changed: names.length, names };
	}
});

/**
 * One-off: intensity used to belong to the site look and now also applies on top of a theme, so
 * players who have a theme go back to the default strength instead of getting a surprise.
 * `bunx convex run migrations:resetThemedIntensity '{"dry": true}' --prod` counts them first, then
 * `'{"dry": false}' --prod` resets them.
 */
export const resetThemedIntensity = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		let changed = 0;
		for (const row of await ctx.db.query("playerThemes").collect()) {
			const player = await ctx.db.get(row.player_id);
			if (player?.chroma_scale === undefined || player.chroma_scale === 1) continue;
			changed += 1;
			if (!dry) await ctx.db.patch(player._id, { chroma_scale: undefined });
		}
		return { dry, changed };
	}
});

/**
 * One-off: rewrites every saved player theme as version 2 (the theme editor redesign). Run it
 * right after the deploy that reads both versions. `bunx convex run migrations:themesToV2
 * '{"dry": true}'` counts first. Rows already on version 2 are skipped; a row that doesn't parse
 * as a theme is left as is and listed (the site already shows it as no theme). `updated_at` and
 * `updated_by` stay: the theme looks the same.
 */
export const themesToV2 = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		let changed = 0;
		let skipped = 0;
		const failed = [];
		for (const row of await ctx.db.query("playerThemes").collect()) {
			let next: string;
			try {
				const json = JSON.parse(row.theme);
				if (json?.version === 2) {
					skipped += 1;
					continue;
				}
				if (json?.version !== 1) throw new Error("not a version 1 theme");
				// Saved rows went through the version 1 schema when they were saved.
				next = JSON.stringify(upgradePlayerTheme(json as PlayerThemeV1));
			} catch (err) {
				failed.push({ player_id: row.player_id, error: (err as Error).message });
				continue;
			}
			changed += 1;
			if (!dry) await ctx.db.patch(row._id, { theme: next });
		}
		return { dry, changed, skipped, failed };
	}
});

/**
 * One-off, run once: the default theme's layer factor went from 0.0011 to 0.0005, so players who
 * set an intensity with no theme of their own get it multiplied by 2.2 to keep their look.
 * Players at 100% (or unset) take the new default; players with a theme keep their value, since it
 * scales the theme's own factor. Running it twice would multiply twice, so count with
 * `bunx convex run migrations:rescaleIntensity '{"dry": true}' --prod`, then `'{"dry": false}'`.
 */
export const rescaleIntensity = internalMutation({
	args: { dry: v.boolean() },
	handler: async (ctx, { dry }) => {
		const themed = new Set(
			(await ctx.db.query("playerThemes").collect()).map((row) => row.player_id)
		);
		let changed = 0;
		for (const player of await ctx.db.query("players").collect()) {
			const scale = player.chroma_scale;
			if (scale === undefined || scale === 1 || scale === 0 || themed.has(player._id)) continue;
			changed += 1;
			const next = clampIntensity(Math.round(scale * INTENSITY_RESCALE * 1000) / 1000);
			if (!dry) await ctx.db.patch(player._id, { chroma_scale: next });
		}
		return { dry, changed };
	}
});
