import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import {
	accountProblem,
	AUTO_PROFILES_PER_HOUR,
	HOUR_MS,
	osuAccountValidator,
	type AccountProblem,
	type LoginOutcome
} from "./lib/autoProfile";
import { fail, serverMutation, serverQuery } from "./lib/functions";
import { ownPlayer } from "./lib/ownPlayer";
import { can, ownerOsuId, roleOf } from "./lib/roles";
import { findSession, sessionClient, type SessionClient } from "./lib/sessions";
import { findByOsuId, insertFromOsu, syncExisting } from "./players";
import { signupSettings } from "./siteSettings";
import { locale } from "./validators";
import type { Infer } from "convex/values";
import type { Id } from "./_generated/dataModel";

type Locale = Infer<typeof locale>;

export const getUser = serverQuery({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const [user, player] = await Promise.all([
			ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
				.unique(),
			ownPlayer(ctx, osu_id)
		]);
		if (!user) return null;

		const theme = player
			? await ctx.db
					.query("playerThemes")
					.withIndex("by_player", (q) => q.eq("player_id", player._id))
					.unique()
			: null;

		return {
			...user,
			player_id: player?._id ?? null,
			avatar_url: player?.avatar_url ?? null,
			hue: player?.hue ?? null,
			chroma_scale: player?.chroma_scale ?? null,
			theme: theme?.theme ?? null
		};
	}
});

async function upsertAuthUser(
	ctx: MutationCtx,
	{ osu_id, username, locale }: { osu_id: number; username: string; locale?: Locale }
) {
	const user = await ctx.db
		.query("authUsers")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
		.unique();

	if (user) {
		await ctx.db.patch(user._id, {
			username,
			// the saved language wins over the one the sign-in carried
			...(user.locale ? {} : { locale })
		});
		return user._id;
	}
	return await ctx.db.insert("authUsers", { osu_id, username, locale });
}

export const upsertUser = serverMutation({
	args: { osu_id: v.number(), username: v.string(), locale: v.optional(locale) },
	handler: (ctx, args) => upsertAuthUser(ctx, args)
});

/** Adds this login's session and drops the one the browser had before. */
async function startSession(
	ctx: MutationCtx,
	osu_id: number,
	{ client, replaces_session }: { client?: SessionClient; replaces_session?: string }
): Promise<Id<"sessions"> | undefined> {
	const replaced = replaces_session ? await findSession(ctx, replaces_session) : null;
	if (replaced) await ctx.db.delete(replaced._id);
	// no client = no row to make
	if (!client) return undefined;
	return await ctx.db.insert("sessions", { osu_id, ...client, last_used_at: Date.now() });
}

export type LoginResult = {
	/** false = don't start a session (logins paused). */
	session: boolean;
	outcome: LoginOutcome;
	problem?: AccountProblem;
	player_osu_id?: number;
	deleted_at?: number;
	/** What the cookie carries; only with `session` and a `client`. */
	session_id?: Id<"sessions">;
};

/**
 * Every osu! login: decides whether the account may sign in and whether it gets a player page,
 * all in one transaction, so two logins at once can't make two pages or pass the cap together.
 * Writes one loginEvents row whatever the outcome.
 */
export const login = serverMutation({
	args: {
		osu_id: v.number(),
		username: v.string(),
		locale: v.optional(locale),
		cover_url: v.optional(v.string()),
		avatar_url: v.optional(v.string()),
		previous_usernames: v.array(v.string()),
		account: osuAccountValidator,
		client: v.optional(sessionClient),
		replaces_session: v.optional(v.string())
	},
	handler: async (ctx, args): Promise<LoginResult> => {
		const { osu_id, username, cover_url, avatar_url, previous_usernames, account } = args;
		const now = Date.now();
		const earlier = await ctx.db
			.query("loginEvents")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
			.first();
		const done = async (result: LoginResult) => {
			await ctx.db.insert("loginEvents", {
				osu_id,
				at: now,
				first: earlier === null,
				outcome: result.outcome,
				...(result.problem && { problem: result.problem })
			});
			if (!result.session) return result;
			const session_id = await startSession(ctx, osu_id, args);
			return { ...result, ...(session_id && { session_id }) };
		};

		const settings = await signupSettings(ctx);
		if (!settings.logins && !can(await roleOf(ctx, osu_id), "dashboard.home")) {
			return await done({ session: false, outcome: "blocked_paused" });
		}

		await upsertAuthUser(ctx, { osu_id, username, locale: args.locale });

		const existing = await findByOsuId(ctx, osu_id);
		if (existing?.deleted_at !== undefined) {
			return await done(
				existing.deleted_self
					? { session: true, outcome: "self_deleted", deleted_at: existing.deleted_at }
					: { session: true, outcome: "deleted_by_staff" }
			);
		}
		if (existing) {
			await syncExisting(ctx, existing, {
				name: username,
				cover_url,
				avatar_url,
				previous_usernames
			});
			return await done({ session: true, outcome: "existing_player" });
		}

		const problem = accountProblem(account, now);
		if (problem) return await done({ session: true, outcome: "no_page_checks", problem });
		if (!settings.auto_profiles) return await done({ session: true, outcome: "no_page_paused" });

		const madeLastHour = await ctx.db
			.query("loginEvents")
			.withIndex("by_outcome_at", (q) => q.eq("outcome", "created").gt("at", now - HOUR_MS))
			.take(AUTO_PROFILES_PER_HOUR);
		if (madeLastHour.length >= AUTO_PROFILES_PER_HOUR) {
			await tellOwnerCapReached(ctx, now);
			return await done({ session: true, outcome: "no_page_capped" });
		}

		await insertFromOsu(ctx, {
			osu_id,
			name: username,
			cover_url,
			avatar_url,
			previous_usernames
		});
		await ctx.db.insert("inbox", { osu_id, kind: "profile_created", created_at: now });
		return await done({ session: true, outcome: "created", player_osu_id: osu_id });
	}
});

/** One message per UTC clock hour, however many logins the cap turns away in it. */
async function tellOwnerCapReached(ctx: MutationCtx, now: number) {
	const owner = ownerOsuId();
	if (owner === null) return;
	const hourStart = now - (now % HOUR_MS);
	const thisHour = await ctx.db
		.query("inbox")
		.withIndex("by_recipient", (q) => q.eq("osu_id", owner).gte("created_at", hourStart))
		.collect();
	if (thisHour.some((m) => m.kind === "signup_cap_reached")) return;
	await ctx.db.insert("inbox", { osu_id: owner, kind: "signup_cap_reached", created_at: now });
}

export const setPreferences = serverMutation({
	args: {
		actor_osu_id: v.number(),
		use_my_color: v.optional(v.boolean()),
		replace_others: v.optional(v.boolean())
	},
	handler: async (ctx, { actor_osu_id, use_my_color, replace_others }) => {
		const user = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		if (!user) fail(404, "errors.user.not_found");

		const siteThemeOff = use_my_color !== undefined ? !use_my_color : user.site_hue_off === true;
		if (replace_others === true && siteThemeOff) fail(400, "errors.prefs.needs_site_theme");

		await ctx.db.patch(user._id, {
			...(use_my_color !== undefined && { site_hue_off: !use_my_color }),
			// replacing other pages only makes sense while the site theme is on
			...(siteThemeOff
				? { replace_others: false }
				: replace_others !== undefined && { replace_others })
		});
	}
});

export const setLocale = serverMutation({
	args: { actor_osu_id: v.number(), locale },
	handler: async (ctx, { actor_osu_id, locale }) => {
		const user = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		if (!user) fail(404, "errors.user.not_found");

		await ctx.db.patch(user._id, { locale });
	}
});
