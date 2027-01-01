import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { findByOsuId } from "./lib/players";
import { insertSkin } from "./lib/insertSkin";
import { isLive } from "./lib/live";
import { directDriveLink } from "./lib/links";
import { appendPlayerSkin } from "./lib/relations";
import { sourcesOf } from "./lib/sources";
import { skinFields } from "./validators";

/**
 * One-off, for scripts/import-kurumiw.ts: creates one skin and adds it last on a player's list.
 * A rerun finds the skin by its name and its last (the original) link and skips it; any other
 * skin with that name stops the import instead of guessing.
 */
export const createOne = internalMutation({
	args: { osu_id: v.number(), ...skinFields },
	handler: async (ctx, { osu_id, ...fields }) => {
		const player = await findByOsuId(ctx, osu_id);
		if (!isLive(player)) throw new Error(`no player with osu id ${osu_id}`);

		const last = fields.sources.at(-1)?.url;
		const original = last && directDriveLink(last);
		const same = (
			await ctx.db
				.query("skins")
				.withIndex("by_name", (q) => q.eq("name", fields.name))
				.collect()
		).filter(isLive);
		const mine = same.find((s) => sourcesOf(s).some((d) => d.url === original));
		if (mine) return { id: mine._id, created: false };
		if (same.length > 0) throw new Error(`name taken: ${fields.name}`);

		const id = await insertSkin(ctx.db, fields);
		await appendPlayerSkin(ctx.db, player._id, id);
		return { id, created: true };
	}
});
