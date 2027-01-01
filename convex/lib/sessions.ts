import { DAY_MS } from "./time";
import { v, type Infer } from "convex/values";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";

export const SESSION_DAYS = 30;

export const sessionClient = v.object({
	browser: v.optional(v.string()),
	os: v.optional(v.string()),
	city: v.optional(v.string()),
	country: v.optional(v.string())
});
export type SessionClient = Infer<typeof sessionClient>;

const LAST_USE_SAVE_MS = DAY_MS;

/** True once the saved last use is a day old or more. */
export function lastUseIsOld(last_used_at: number, now: number): boolean {
	return now - last_used_at >= LAST_USE_SAVE_MS;
}

export async function findSession(ctx: QueryCtx, id: string): Promise<Doc<"sessions"> | null> {
	const sessionId = ctx.db.normalizeId("sessions", id);
	return sessionId ? await ctx.db.get(sessionId) : null;
}

export function sessionsOf(ctx: QueryCtx, osuId: number) {
	return ctx.db
		.query("sessions")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.collect();
}

/** Returns how many it ended. */
export async function endSessionsOf(ctx: MutationCtx, osuId: number): Promise<number> {
	const sessions = await sessionsOf(ctx, osuId);
	for (const session of sessions) await ctx.db.delete(session._id);
	return sessions.length;
}
