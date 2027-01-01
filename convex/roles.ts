import { v } from "convex/values";
import { query } from "./_generated/server";
import { logActivity, personTarget } from "./lib/activity";
import { fail, serverQuery, staffMutation, staffQuery } from "./lib/functions";
import { findSession } from "./lib/sessions";
import { isTranslator } from "./lib/translator";
import { ownerOsuId, roleOf, type Role } from "./lib/roles";

/** The signed-in person's role, for SvelteKit's checks (Convex checks again on every write). */
export const roleFor = serverQuery({
	args: { osu_id: v.number() },
	handler: (ctx, { osu_id }) => roleOf(ctx, osu_id)
});

/**
 * The signed-in person with their role, Translator badge and saved language, in one call per
 * request. null when the session has ended. `osu_id` is for dev, which has no session.
 */
export const viewer = serverQuery({
	args: { session_id: v.optional(v.string()), osu_id: v.optional(v.number()) },
	handler: async (ctx, args) => {
		let osu_id = args.osu_id;
		let last_used_at: number | null = null;
		if (args.session_id !== undefined) {
			const session = await findSession(ctx, args.session_id);
			if (!session) return null;
			osu_id = session.osu_id;
			last_used_at = session.last_used_at;
		}
		if (osu_id === undefined) return null;

		const [role, translator, user] = await Promise.all([
			roleOf(ctx, osu_id),
			isTranslator(ctx, osu_id),
			ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
				.unique()
		]);
		return { osu_id, role, translator, locale: user?.locale ?? null, last_used_at };
	}
});

/** Everyone with a role, the Owner included: what the staff badges read. */
export const staffRoles = query({
	args: {},
	handler: async (ctx): Promise<{ osu_id: number; role: Role }[]> => {
		const rows = await ctx.db.query("roles").collect();
		const owner = ownerOsuId();
		return [
			...(owner ? [{ osu_id: owner, role: "owner" as const }] : []),
			...rows.filter((r) => r.osu_id !== owner).map((r) => ({ osu_id: r.osu_id, role: r.role }))
		];
	}
});

/** The Team page: Admins and Moderators with their player name when they have a profile. */
export const team = staffQuery("team.manage")({
	args: {},
	handler: async (ctx) => {
		const rows = await ctx.db.query("roles").collect();
		return Promise.all(
			rows.map(async (r) => {
				const player = await ctx.db
					.query("players")
					.withIndex("by_osu_id", (q) => q.eq("osu_id", r.osu_id))
					.unique();
				return { osu_id: r.osu_id, role: r.role, name: player?.name ?? null };
			})
		);
	}
});

export const setRole = staffMutation("team.manage")({
	args: { osu_id: v.number(), role: v.union(v.literal("admin"), v.literal("moderator")) },
	handler: async (ctx, { osu_id, role }) => {
		// The Owner's role comes from the environment, so it can't be set here.
		if (osu_id === ownerOsuId()) fail(409, "errors.access.owner_from_env");
		const row = await ctx.db
			.query("roles")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
			.unique();
		if (row?.role === role) return;
		if (row) await ctx.db.patch(row._id, { role });
		else await ctx.db.insert("roles", { osu_id, role, added_by: ctx.actorOsuId });
		await logActivity(ctx, ctx.actorOsuId, {
			area: "team",
			action: row ? "role_changed" : "role_given",
			...(await personTarget(ctx, osu_id)),
			role
		});
	}
});

export const removeRole = staffMutation("team.manage")({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const row = await ctx.db
			.query("roles")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
			.unique();
		if (!row) return;
		await ctx.db.delete(row._id);
		await logActivity(ctx, ctx.actorOsuId, {
			area: "team",
			action: "role_removed",
			...(await personTarget(ctx, osu_id)),
			role: row.role
		});
	}
});
