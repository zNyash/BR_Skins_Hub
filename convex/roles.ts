import { v } from "convex/values";
import { query, type MutationCtx } from "./_generated/server";
import { logActivity, playerTarget } from "./lib/activity";
import { fail, serverQuery, staffMutation, staffQuery } from "./lib/functions";
import { nameOf } from "./lib/names";
import { isTranslator } from "./lib/translator";
import { ownerOsuId, roleOf, type Role } from "./lib/roles";

/** The signed-in person's role, for SvelteKit's checks (Convex checks again on every write). */
export const roleFor = serverQuery({
	args: { osu_id: v.number() },
	handler: (ctx, { osu_id }) => roleOf(ctx, osu_id)
});

/** Role, Translator badge and saved language of the signed-in person, in one call per request. */
export const viewer = serverQuery({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const [role, translator, user] = await Promise.all([
			roleOf(ctx, osu_id),
			isTranslator(ctx, osu_id),
			ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
				.unique()
		]);
		return { role, translator, locale: user?.locale ?? null };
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

/** The person a team line is about: their page when they have one, else just their name. */
async function memberTarget(ctx: MutationCtx, osu_id: number) {
	const player = await ctx.db
		.query("players")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osu_id))
		.unique();
	return player ? playerTarget(player) : { target_name: await nameOf(ctx, osu_id) };
}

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
			...(await memberTarget(ctx, osu_id)),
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
			...(await memberTarget(ctx, osu_id)),
			role: row.role
		});
	}
});
