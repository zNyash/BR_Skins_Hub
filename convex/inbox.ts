import { DAY_MS } from "./lib/time";
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { fail, serverMutation, serverQuery } from "./lib/functions";

const MAX_MESSAGES = 30;
const READ_KEEP_DAYS = 90;

/** The signed-in person's messages, newest first, and how many are unread in total. */
export const mine = serverQuery({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const all = await ctx.db
			.query("inbox")
			.withIndex("by_recipient", (q) => q.eq("osu_id", actor_osu_id))
			.order("desc")
			.collect();
		const unread = all.filter((m) => m.read_at === undefined).length;
		return { unread, messages: all.slice(0, MAX_MESSAGES) };
	}
});

export const markAllRead = serverMutation({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const now = Date.now();
		const rows = await ctx.db
			.query("inbox")
			.withIndex("by_recipient", (q) => q.eq("osu_id", actor_osu_id))
			.collect();
		for (const row of rows) {
			if (row.read_at === undefined) await ctx.db.patch(row._id, { read_at: now });
		}
	}
});

export const remove = serverMutation({
	args: { actor_osu_id: v.number(), id: v.string() },
	handler: async (ctx, { actor_osu_id, id }) => {
		const messageId = ctx.db.normalizeId("inbox", id);
		const message = messageId && (await ctx.db.get(messageId));
		if (!message || message.osu_id !== actor_osu_id) fail(404, "errors.inbox.not_found");
		await ctx.db.delete(message._id);
	}
});

/** Daily: read messages go after 90 days; unread ones stay. */
export const cleanup = internalMutation({
	args: {},
	handler: async (ctx) => {
		const cutoff = Date.now() - READ_KEEP_DAYS * DAY_MS;
		for (const row of await ctx.db.query("inbox").collect()) {
			if (row.read_at !== undefined && row.read_at < cutoff) await ctx.db.delete(row._id);
		}
	}
});
