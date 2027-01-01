import { v } from "convex/values";
import { query, type MutationCtx } from "./_generated/server";
import { fail, staffMutation, staffQuery } from "./lib/functions";
import { checkFix, pushHistory } from "./lib/translations";
import { locale } from "./validators";

/** For the site version before publishing existed, still up while a deploy runs. Remove next. */
export const overrides = query({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db.query("translations").collect();
		return rows.map(({ key, locale, text }) => ({ key, locale, text }));
	}
});

/** Every fix, to preview on the site and to publish. Without the history, which neither needs. */
export const fixes = staffQuery("translations.edit")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db.query("translations").collect();
		return rows.map(({ key, locale, text, base_en, base_pt, sent_text }) => ({
			key,
			locale,
			text,
			base_en,
			base_pt,
			sent_text
		}));
	}
});

/** Every fix with its history, and the osu! names of who made them, for the Translations page. */
export const list = staffQuery("translations.edit")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db.query("translations").collect();
		const ids = new Set(rows.flatMap((r) => [r.updated_by, ...r.history.map((h) => h.by)]));
		const names: { osu_id: number; name: string }[] = [];
		for (const osuId of ids) {
			const user = await ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
				.unique();
			if (user) names.push({ osu_id: osuId, name: user.username });
		}
		return {
			rows: rows.map((r) => ({
				key: r.key,
				locale: r.locale,
				text: r.text,
				base_en: r.base_en,
				base_pt: r.base_pt,
				sent_text: r.sent_text,
				updated_by: r.updated_by,
				updated_at: r.updated_at,
				history: r.history
			})),
			names
		};
	}
});

// `english`, `base_en` and `base_pt` are the repo lines, sent by the SvelteKit route from its
// bundled dictionaries; Convex can't read them.
const fixArgs = {
	key: v.string(),
	locale,
	english: v.string(),
	base_en: v.string(),
	base_pt: v.string()
};

type Fix = {
	key: string;
	locale: "en" | "pt";
	text: string;
	english: string;
	base_en: string;
	base_pt: string;
};

function findRow(ctx: MutationCtx, key: string, l: "en" | "pt") {
	return ctx.db
		.query("translations")
		.withIndex("by_key_locale", (q) => q.eq("key", key).eq("locale", l))
		.unique();
}

async function saveFix(ctx: MutationCtx, actor: number, fix: Fix) {
	const problem = checkFix(fix.english, fix.text);
	if (problem) fail(400, problem);
	const now = Date.now();
	const row = await findRow(ctx, fix.key, fix.locale);
	const fields = {
		text: fix.text,
		base_en: fix.base_en,
		base_pt: fix.base_pt,
		updated_by: actor,
		updated_at: now
	};
	if (!row) {
		await ctx.db.insert("translations", {
			key: fix.key,
			locale: fix.locale,
			...fields,
			history: []
		});
		return;
	}
	// Saving the same text again only marks the line as reviewed against the current repo text.
	const history =
		row.text === fix.text
			? row.history
			: pushHistory(row.history, { text: row.text, by: row.updated_by, at: row.updated_at });
	await ctx.db.patch(row._id, { ...fields, history });
}

export const save = staffMutation("translations.edit")({
	args: { ...fixArgs, text: v.string() },
	handler: async (ctx, args) => saveFix(ctx, ctx.actorOsuId, args)
});

/** Back to the repo text: the fix and its history are gone. */
export const reset = staffMutation("translations.edit")({
	args: { key: v.string(), locale },
	handler: async (ctx, { key, locale }) => {
		const row = await findRow(ctx, key, locale);
		if (row) await ctx.db.delete(row._id);
	}
});

/** Puts an earlier version back, as a new save. */
export const restore = staffMutation("translations.edit")({
	args: { ...fixArgs, index: v.number() },
	handler: async (ctx, { index, ...args }) => {
		const row = await findRow(ctx, args.key, args.locale);
		const version = row?.history[index];
		if (!version) fail(404, "errors.translation_no_version");
		await saveFix(ctx, ctx.actorOsuId, { ...args, text: version.text });
	}
});

/** Remembers what a publish sent. A line edited or reset meanwhile keeps waiting. */
export const markSent = staffMutation("translations.publish")({
	args: { sent: v.array(v.object({ key: v.string(), locale, text: v.string() })) },
	handler: async (ctx, { sent }) => {
		for (const { key, locale, text } of sent) {
			const row = await findRow(ctx, key, locale);
			if (row?.text === text) await ctx.db.patch(row._id, { sent_text: text });
		}
	}
});
