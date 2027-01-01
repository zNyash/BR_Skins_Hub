import { MAX_INTENSITY } from "./lib/intensity";
import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import type { Id } from "./_generated/dataModel";
import { changedFields, logPlayerEdit } from "./lib/activity";
import { fail, serverMutation, staffMutation } from "./lib/functions";
import { isLive, isPublic } from "./lib/live";
import { ownPlayer } from "./lib/ownPlayer";
import { findByOsuId } from "./players";

/** The API route has validated the content; Convex only guards the size. */
const MAX_THEME_LENGTH = 32_768;

async function themeRow(ctx: MutationCtx, playerId: Id<"players">) {
	return await ctx.db
		.query("playerThemes")
		.withIndex("by_player", (q) => q.eq("player_id", playerId))
		.unique();
}

async function putTheme(
	ctx: MutationCtx,
	playerId: Id<"players">,
	row: { theme: string; copyable: boolean; copied_from?: Id<"players">; updated_by: number }
) {
	if (row.theme.length > MAX_THEME_LENGTH) fail(413, "errors.theme.too_large");
	const existing = await themeRow(ctx, playerId);
	// A save that leaves the theme as it was (only copyable or the hue changed) keeps the credit.
	const copied_from =
		row.copied_from ?? (existing?.theme === row.theme ? existing.copied_from : undefined);
	const doc = { player_id: playerId, ...row, copied_from, updated_at: Date.now() };
	if (existing) await ctx.db.replace(existing._id, doc);
	else await ctx.db.insert("playerThemes", doc);
}

async function removeTheme(ctx: MutationCtx, playerId: Id<"players">) {
	const existing = await themeRow(ctx, playerId);
	if (existing) await ctx.db.delete(existing._id);
}

/** `null` clears the hue (JSON drops undefined, so null is how "remove" reaches Convex). */
async function saveTheme(
	ctx: MutationCtx,
	playerId: Id<"players">,
	by: number,
	{
		theme,
		hue,
		copyable,
		chroma_scale
	}: { theme: string; hue: number | null; copyable: boolean; chroma_scale?: number }
) {
	if (chroma_scale !== undefined && !(chroma_scale >= 0 && chroma_scale <= MAX_INTENSITY))
		fail(400, "errors.field.between", { min: 0, max: MAX_INTENSITY });
	await putTheme(ctx, playerId, { theme, copyable, updated_by: by });
	// A save without an intensity leaves it as it was.
	await ctx.db.patch(playerId, {
		hue: hue ?? undefined,
		...(chroma_scale !== undefined && { chroma_scale })
	});
}

/** A deleted player is gone for staff edits too. */
async function liveTarget(ctx: MutationCtx, playerId: Id<"players">) {
	const player = await ctx.db.get(playerId);
	return isLive(player) ? player : fail(404, "errors.player.not_found");
}

export const saveOwn = serverMutation({
	args: {
		actor_osu_id: v.number(),
		theme: v.string(),
		hue: v.union(v.number(), v.null()),
		copyable: v.boolean(),
		chroma_scale: v.optional(v.number())
	},
	handler: async (ctx, { actor_osu_id, ...theme }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.player.no_own_page");
		await saveTheme(ctx, player._id, actor_osu_id, theme);
	}
});

export const removeOwn = serverMutation({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.player.no_own_page");
		await removeTheme(ctx, player._id);
	}
});

/** A snapshot of another player's theme, hue and intensity; later changes to the source don't follow. */
export const copy = serverMutation({
	args: { actor_osu_id: v.number(), from_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id, from_osu_id }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.player.no_own_page");
		if (from_osu_id === actor_osu_id) fail(400, "errors.theme.copy_self");

		const source = await findByOsuId(ctx, from_osu_id);
		const row = isPublic(source) ? await themeRow(ctx, source._id) : null;
		if (!isPublic(source) || !row?.copyable) fail(404, "errors.theme.not_found");

		await putTheme(ctx, player._id, {
			theme: row.theme,
			copyable: false,
			copied_from: source._id,
			updated_by: actor_osu_id
		});
		await ctx.db.patch(player._id, { hue: source.hue, chroma_scale: source.chroma_scale });
	}
});

export const saveFor = staffMutation("themes.edit")({
	args: {
		player_id: v.id("players"),
		theme: v.string(),
		hue: v.union(v.number(), v.null()),
		copyable: v.boolean()
	},
	handler: async (ctx, { player_id, ...theme }) => {
		const player = await liveTarget(ctx, player_id);
		const before = { ...(await themeRow(ctx, player_id)), hue: player.hue };
		if (changedFields(before, theme).length === 0) return;
		await saveTheme(ctx, player_id, ctx.actorOsuId, theme);
		await logPlayerEdit(ctx, ctx.actorOsuId, player, "theme_edited");
	}
});

export const removeFor = staffMutation("themes.edit")({
	args: { player_id: v.id("players") },
	handler: async (ctx, { player_id }) => {
		const player = await liveTarget(ctx, player_id);
		if (!(await themeRow(ctx, player_id))) return;
		await removeTheme(ctx, player_id);
		await logPlayerEdit(ctx, ctx.actorOsuId, player, "theme_removed");
	}
});
