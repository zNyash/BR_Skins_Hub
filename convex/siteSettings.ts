import type { QueryCtx } from "./_generated/server";

/** The Owner's Sign-ups switches. No row yet means both are on. */
export async function signupSettings(ctx: QueryCtx) {
	const row = await ctx.db.query("siteSettings").first();
	return { auto_profiles: !row?.auto_profiles_off, logins: !row?.logins_off };
}
