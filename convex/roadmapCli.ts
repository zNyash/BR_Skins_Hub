// The roadmap for Claude: internal functions, callable only through the Convex CLI or dashboard,
// e.g. `bunx convex run roadmapCli:list --prod`. They read and write only `roadmapCards`.

import { v } from "convex/values";
import { internalMutation, internalQuery } from "./_generated/server";
import { fail } from "./lib/functions";
import { mapArtifact } from "./lib/roadmap";
import * as ops from "./lib/roadmapOps";
import type { Id } from "./_generated/dataModel";

export const list = internalQuery({ args: {}, handler: (ctx) => ops.listBoard(ctx) });

export const add = internalMutation({ args: ops.createArgs, handler: ops.create });
export const edit = internalMutation({ args: ops.updateArgs, handler: ops.update });
export const move = internalMutation({ args: ops.moveArgs, handler: ops.move });
export const group = internalMutation({ args: ops.groupArgs, handler: ops.group });
export const ungroup = internalMutation({ args: ops.idArgs, handler: ops.ungroup });
export const remove = internalMutation({ args: ops.idArgs, handler: ops.remove });

/**
 * One-time move of the old claude.ai artifact backlog: `{ features, items }` as the artifact
 * stored them. Refuses when the board already has cards, so running it twice can't duplicate it.
 */
export const importArtifact = internalMutation({
	args: { features: v.record(v.string(), v.any()), items: v.record(v.string(), v.any()) },
	handler: async (ctx, { features, items }) => {
		if (await ctx.db.query("roadmapCards").first()) fail(409, "The roadmap already has cards");
		const ids: Record<string, Id<"roadmapCards">> = {};
		// Features come first in the rows, so a card's parent is always inserted before it.
		for (const row of mapArtifact(features, items)) {
			const parent_id = row.parent ? ids[row.parent] : undefined;
			// mapArtifact never sets `needs`: the artifact had no links between features.
			const card = row.card as Omit<typeof row.card, "needs">;
			ids[row.key] = await ctx.db.insert("roadmapCards", {
				...card,
				...(parent_id ? { parent_id } : {}),
				created_at: card.created_at ?? Date.now()
			});
		}
		return { cards: Object.keys(ids).length };
	}
});
