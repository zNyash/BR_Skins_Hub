import { v } from "convex/values";
import type { QueryCtx } from "./_generated/server";
import { HOUR_MS } from "./lib/autoProfile";
import { staffMutation, staffQuery } from "./lib/functions";

/** The Owner's Sign-ups switches. No row yet means both are on. */
export async function signupSettings(ctx: QueryCtx) {
	const row = await ctx.db.query("siteSettings").first();
	return { auto_profiles: !row?.auto_profiles_off, logins: !row?.logins_off };
}

/** The dashboard's Sign-ups card: both switches and the pages made in the last hour. */
export const signups = staffQuery("signups.manage")({
	args: {},
	handler: async (ctx) => {
		const made = await ctx.db
			.query("loginEvents")
			.withIndex("by_outcome_at", (q) => q.eq("outcome", "created").gt("at", Date.now() - HOUR_MS))
			.collect();
		return { ...(await signupSettings(ctx)), created_last_hour: made.length };
	}
});

export const setSignups = staffMutation("signups.manage")({
	args: { auto_profiles: v.optional(v.boolean()), logins: v.optional(v.boolean()) },
	handler: async (ctx, { auto_profiles, logins }) => {
		const patch = {
			...(auto_profiles !== undefined && { auto_profiles_off: !auto_profiles }),
			...(logins !== undefined && { logins_off: !logins })
		};
		const row = await ctx.db.query("siteSettings").first();
		if (row) await ctx.db.patch(row._id, patch);
		else await ctx.db.insert("siteSettings", patch);
	}
});
