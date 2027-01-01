import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { fail } from "./functions";
import { isLive } from "./live";
import { sameValue } from "./setup";
import { DAY_MS } from "./time";
import { mergeUsernames } from "./usernames";

export function findByOsuId(ctx: QueryCtx, osuId: number) {
	return ctx.db
		.query("players")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
}

/** The signed-in account's player page, found by osu! id on every read, so a page made after the
 * login shows up without logging in again and a deleted one reads as gone. */
export async function ownPlayer(ctx: QueryCtx, osuId: number) {
	const player = await findByOsuId(ctx, osuId);
	return isLive(player) ? player : null;
}

export async function requireOwnPlayer(ctx: QueryCtx, osuId: number, errorKey: string) {
	return (await ownPlayer(ctx, osuId)) ?? fail(403, errorKey);
}

// Previous usernames are curated by admins, so new ones are added but none are dropped.
type OsuFields = {
	name: string;
	cover_url?: string;
	avatar_url?: string;
	previous_usernames: string[];
};

/** Brings a live player up to date with their osu! profile. */
export async function syncExisting(ctx: MutationCtx, existing: Doc<"players">, fields: OsuFields) {
	const { name, cover_url, avatar_url, previous_usernames } = fields;
	const now = Date.now();
	const usernames = mergeUsernames(existing.previous_usernames ?? [], previous_usernames);
	const changed =
		existing.name !== name ||
		existing.cover_url !== cover_url ||
		existing.avatar_url !== avatar_url ||
		!sameValue(usernames, existing.previous_usernames ?? []);
	// Every write here makes the cached whole-table queries read all players again, so a
	// login that changes nothing only refreshes synced_at, and at most once a day.
	if (changed) {
		await ctx.db.patch(existing._id, {
			name,
			cover_url,
			avatar_url,
			previous_usernames: usernames,
			updated_at: now,
			synced_at: now
		});
	} else if (existing.synced_at === undefined || now - existing.synced_at > DAY_MS) {
		await ctx.db.patch(existing._id, { synced_at: now });
	} else {
		return existing;
	}
	return await ctx.db.get(existing._id);
}

export async function insertFromOsu(ctx: MutationCtx, fields: OsuFields & { osu_id: number }) {
	const now = Date.now();
	return await ctx.db.insert("players", { ...fields, updated_at: now, synced_at: now });
}
