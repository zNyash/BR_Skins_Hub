import { can, type Permission, type Role } from "$convex/lib/roles";

export type SectionId =
	| "home"
	| "players"
	| "skins"
	| "devices"
	| "roadmap"
	| "translations"
	| "theme"
	| "team"
	| "deleted";

export type Section = {
	id: SectionId;
	path: string;
	label: string;
	icon: string;
	permission: Permission;
};

/** The dashboard's sections in nav order, each with the permission it needs. */
export const SECTIONS: readonly Section[] = [
	{ id: "home", path: "/dashboard", label: "Home", icon: "house", permission: "dashboard.home" },
	{
		id: "players",
		path: "/dashboard/players",
		label: "Players",
		icon: "users",
		permission: "content.edit"
	},
	{
		id: "skins",
		path: "/dashboard/skins",
		label: "Skins",
		icon: "palette",
		permission: "content.edit"
	},
	{
		id: "devices",
		path: "/dashboard/devices",
		label: "Devices",
		icon: "cpu",
		permission: "content.edit"
	},
	{
		id: "roadmap",
		path: "/dashboard/roadmap",
		label: "Roadmap",
		icon: "kanban",
		permission: "roadmap.view"
	},
	{
		id: "translations",
		path: "/dashboard/translations",
		label: "Translations",
		icon: "languages",
		permission: "translations.edit"
	},
	{
		id: "theme",
		path: "/dashboard/theme",
		label: "Theme",
		icon: "swatch-book",
		permission: "theme.use"
	},
	{ id: "team", path: "/dashboard/team", label: "Team", icon: "shield", permission: "team.manage" },
	{
		id: "deleted",
		path: "/dashboard/deleted",
		label: "Deleted",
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
