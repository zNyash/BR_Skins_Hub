import { can, type Permission, type Role } from "$convex/lib/roles";
import type { TKey } from "$lib/i18n/dict";

export type SectionId =
	| "home"
	| "players"
	| "skins"
	| "requests"
	| "devices"
	| "roadmap"
	| "translations"
	| "theme"
	| "team"
	| "deleted";

export type Section = {
	id: SectionId;
	path: string;
	/** A dictionary key. */
	label: TKey;
	icon: string;
	permission: Permission;
};

/** The dashboard's sections in nav order, each with the permission it needs. */
export const SECTIONS: readonly Section[] = [
	{
		id: "home",
		path: "/dashboard",
		label: "dashboard.section.home",
		icon: "house",
		permission: "dashboard.home"
	},
	{
		id: "players",
		path: "/dashboard/players",
		label: "dashboard.section.players",
		icon: "users",
		permission: "content.edit"
	},
	{
		id: "skins",
		path: "/dashboard/skins",
		label: "dashboard.section.skins",
		icon: "palette",
		permission: "content.edit"
	},
	{
		id: "requests",
		path: "/dashboard/requests",
		label: "dashboard.section.requests",
		icon: "inbox",
		permission: "requests.handle"
	},
	{
		id: "devices",
		path: "/dashboard/devices",
		label: "dashboard.section.devices",
		icon: "cpu",
		permission: "content.edit"
	},
	{
		id: "roadmap",
		path: "/dashboard/roadmap",
		label: "dashboard.section.roadmap",
		icon: "kanban",
		permission: "roadmap.view"
	},
	{
		id: "translations",
		path: "/dashboard/translations",
		label: "dashboard.section.translations",
		icon: "languages",
		permission: "translations.edit"
	},
	{
		id: "theme",
		path: "/dashboard/theme",
		label: "dashboard.section.theme",
		icon: "swatch-book",
		permission: "theme.use"
	},
	{
		id: "team",
		path: "/dashboard/team",
		label: "dashboard.section.team",
		icon: "shield",
		permission: "team.manage"
	},
	{
		id: "deleted",
		path: "/dashboard/deleted",
		label: "dashboard.section.deleted",
		icon: "trash-2",
		permission: "deleted.manage"
	}
];

/** The sections this person can use; `translator` is the Translator badge (Translations only). */
export function visibleSections(role: Role | null | undefined, translator = false): Section[] {
	return SECTIONS.filter((s) => can(role, s.permission, translator));
}

/** The section a dashboard path belongs to (Home only for /dashboard itself). */
export function sectionAt(pathname: string): Section | undefined {
	if (pathname === "/dashboard" || pathname === "/dashboard/") return SECTIONS[0];
	return SECTIONS.slice(1).find((s) => pathname === s.path || pathname.startsWith(s.path + "/"));
}
