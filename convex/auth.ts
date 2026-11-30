import { v } from "convex/values";
import { fail, serverMutation, serverQuery } from "./lib/functions";

export const getUser = serverQuery({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const user = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
			.unique();
		if (!user) return null;

		const player = user.player_id ? await ctx.db.get(user.player_id) : null;
		return { ...user, hue: player?.hue ?? null };
	}
});

export const upsertUser = serverMutation({
	args: { osu_id: v.number(), username: v.string() },
	handler: async (ctx, { osu_id, username }) => {
		const [user, player] = await Promise.all([
			ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
				.unique(),
			ctx.db
				.query("players")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
				.unique()
		]);

		if (user) {
			await ctx.db.patch(user._id, { username, player_id: player?._id });
			return user._id;
		}
		return await ctx.db.insert("authUsers", { osu_id, username, player_id: player?._id });
	}
});

export const setUseMyColor = serverMutation({
	args: { actor_osu_id: v.number(), use_my_color: v.boolean() },
	handler: async (ctx, { actor_osu_id, use_my_color }) => {
		const user = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		if (!user) fail(404, "User not found");

		await ctx.db.patch(user._id, { site_hue_off: !use_my_color });
	}
});
