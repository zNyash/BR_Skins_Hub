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
import { findByOsuId, insertFromOsu, syncExisting } from "./players";
import { signupSettings } from "./siteSettings";
import { locale } from "./validators";
import type { Infer } from "convex/values";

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

		return { ...user, player_id: player?._id ?? null, hue: player?.hue ?? null };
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

export type LoginResult = {
	/** false = don't start a session (logins paused). */
	session: boolean;
	outcome: LoginOutcome;
	problem?: AccountProblem;
	player_osu_id?: number;
	deleted_at?: number;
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
		previous_usernames: v.array(v.string()),
		account: osuAccountValidator
	},
	handler: async (ctx, args): Promise<LoginResult> => {
		const { osu_id, username, cover_url, previous_usernames, account } = args;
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
			return result;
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
			await syncExisting(ctx, existing, { name: username, cover_url, previous_usernames });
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

		await insertFromOsu(ctx, { osu_id, name: username, cover_url, previous_usernames });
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

export const setUseMyColor = serverMutation({
	args: { actor_osu_id: v.number(), use_my_color: v.boolean() },
	handler: async (ctx, { actor_osu_id, use_my_color }) => {
		const user = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		if (!user) fail(404, "errors.user.not_found");

		await ctx.db.patch(user._id, { site_hue_off: !use_my_color });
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
