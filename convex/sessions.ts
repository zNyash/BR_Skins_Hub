import { DAY_MS } from "./lib/time";
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { logActivity, personTarget } from "./lib/activity";
import { fail, serverMutation, serverQuery, staffMutation } from "./lib/functions";
import {
	endSessionsOf,
	findSession,
	lastUseIsOld,
	SESSION_DAYS,
	sessionClient,
	sessionsOf
} from "./lib/sessions";

/** The signed-in person's sessions, last used first. */
export const mine = serverQuery({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const sessions = await sessionsOf(ctx, actor_osu_id);
		return sessions
			.sort((a, b) => b.last_used_at - a.last_used_at)
			.map((s) => ({
				id: s._id,
				browser: s.browser ?? null,
				os: s.os ?? null,
				city: s.city ?? null,
				country: s.country ?? null,
				created_at: s._creationTime,
				last_used_at: s.last_used_at
			}));
	}
});

export const endOwn = serverMutation({
	args: { actor_osu_id: v.number(), id: v.string() },
	handler: async (ctx, { actor_osu_id, id }) => {
		const session = await findSession(ctx, id);
		if (!session || session.osu_id !== actor_osu_id) fail(404, "errors.session.not_found");
		await ctx.db.delete(session._id);
	}
});

export const endAllOwn = serverMutation({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		await endSessionsOf(ctx, actor_osu_id);
	}
});

/** Log out: a session that already ended is fine. */
export const end = serverMutation({
	args: { session_id: v.string() },
	handler: async (ctx, { session_id }) => {
		const session = await findSession(ctx, session_id);
		if (session) await ctx.db.delete(session._id);
	}
});

export const touch = serverMutation({
	args: { session_id: v.string(), client: sessionClient },
	handler: async (ctx, { session_id, client }) => {
		const session = await findSession(ctx, session_id);
		const now = Date.now();
		// checked again here so requests that arrive together write once
		if (!session || !lastUseIsOld(session.last_used_at, now)) return;
		// every field is listed, so one the new client lacks gets cleared
		await ctx.db.patch(session._id, {
			browser: client.browser,
			os: client.os,
			city: client.city,
			country: client.country,
			last_used_at: now
		});
	}
});

export const endAllOf = staffMutation("sessions.end")({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const ended = await endSessionsOf(ctx, osu_id);
		if (ended === 0 || osu_id === ctx.actorOsuId) return;
		await logActivity(ctx, ctx.actorOsuId, {
			area: "players",
			action: "sessions_ended",
			...(await personTarget(ctx, osu_id))
		});
	}
});

/** Daily: sessions older than a login lasts. Reads only the expired ones. */
export const cleanup = internalMutation({
	args: {},
	handler: async (ctx) => {
		const cutoff = Date.now() - SESSION_DAYS * DAY_MS;
		const expired = await ctx.db
			.query("sessions")
			.withIndex("by_creation_time", (q) => q.lt("_creationTime", cutoff))
			.collect();
		for (const session of expired) await ctx.db.delete(session._id);
	}
});
