import { query } from "./_generated/server";

/** The live fixes, for the site to merge over the dictionaries. Only what the site needs. */
export const overrides = query({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db.query("translations").collect();
		return rows.map(({ key, locale, text }) => ({ key, locale, text }));
	}
});
