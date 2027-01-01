import type { QueryCtx } from "../_generated/server";

export const ROLES = ["moderator", "admin", "owner"] as const;
export type Role = (typeof ROLES)[number];
/** The roles the Owner hands out; the Owner itself comes from OWNER_OSU_ID. */
export type TeamRole = Exclude<Role, "owner">;

/** Each permission and the lowest role that has it; a higher role has all of a lower one's. */
export const PERMISSIONS = {
	"requests.handle": "moderator",
	"dashboard.home": "moderator",
	"reports.review": "moderator",
	"content.edit": "admin",
	"content.delete": "admin",
	"themes.edit": "admin",
	"activity.credits": "moderator",
	"activity.view": "admin",
	"roadmap.view": "admin",
	"deleted.manage": "owner",
	"signups.manage": "owner",
	"badges.give": "owner",
	"roadmap.edit": "owner",
	"theme.use": "owner",
	"team.manage": "owner",
	"sessions.end": "owner",
	"translations.edit": "owner",
	"translations.publish": "owner"
} as const satisfies Record<string, Role>;

export type Permission = keyof typeof PERMISSIONS;

/** `translator` (the Translator badge) only adds `translations.edit`; every other permission ignores it. */
export function can(
	role: Role | null | undefined,
	permission: Permission,
	translator = false
): boolean {
	if (translator && permission === "translations.edit") return true;
	return role != null && ROLES.indexOf(role) >= ROLES.indexOf(PERMISSIONS[permission]);
}

export function ownerOsuId(raw = process.env.OWNER_OSU_ID): number | null {
	const id = Number(raw);
	return Number.isInteger(id) && id > 0 ? id : null;
}

/** The role of an osu! account: the Owner from the environment, else its `roles` row. */
export async function roleOf(ctx: QueryCtx, osuId: number): Promise<Role | null> {
	if (osuId === ownerOsuId()) return "owner";
	const row = await ctx.db
		.query("roles")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
	return row?.role ?? null;
}
