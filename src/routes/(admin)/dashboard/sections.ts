import { can, type Permission, type Role } from "$convex/lib/roles";
import type { TKey } from "$lib/i18n/dict";

export type SectionId =
	| "home"
	| "players"
	| "skins"
	| "requests"
	| "reports"
	| "setups"
	| "devices"
	| "roadmap"
	| "translations"
	| "theme"
	| "activity"
	| "team"
	| "deleted"
	| "docs";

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
		icon: "brush",
		permission: "requests.handle"
	},
	{
		id: "reports",
		path: "/dashboard/reports",
		label: "dashboard.section.reports",
		icon: "flag",
		permission: "reports.review"
	},
	{
		id: "setups",
		path: "/dashboard/setups",
		label: "dashboard.section.setups",
		icon: "link",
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
		id: "activity",
		path: "/dashboard/activity",
		label: "dashboard.section.activity",
		icon: "history",
		permission: "activity.view"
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
	},
	{
		id: "docs",
		path: "/dashboard/docs",
		label: "dashboard.section.docs",
		icon: "book-open",
		permission: "dashboard.home"
	}
];

/** Plain links shown after the groups, at the bottom of the nav. */
const TRAILING: SectionId[] = ["docs"];
export const isTrailing = (id: SectionId) => TRAILING.includes(id);

/** The sections this person can use; `translator` is the Translator badge (Translations only). */
export function visibleSections(role: Role | null | undefined, translator = false): Section[] {
	return SECTIONS.filter((s) => can(role, s.permission, translator));
}

/** The section a dashboard path belongs to (Home only for /dashboard itself). */
export function sectionAt(pathname: string): Section | undefined {
	if (pathname === "/dashboard" || pathname === "/dashboard/") return SECTIONS[0];
	return SECTIONS.slice(1).find((s) => pathname === s.path || pathname.startsWith(s.path + "/"));
}

export type GroupId = "requests" | "content" | "project" | "manage";

export type Group = {
	id: GroupId;
	/** A dictionary key. */
	label: TKey;
	icon: string;
	sections: SectionId[];
};

/** The folding groups in nav order. Home stays outside them. */
export const GROUPS: readonly Group[] = [
	{
		id: "requests",
		label: "dashboard.group.requests",
		icon: "inbox",
		sections: ["requests", "reports", "setups"]
	},
	{
		id: "content",
		label: "dashboard.group.content",
		icon: "layers",
		sections: ["players", "skins", "devices"]
	},
	{
		id: "project",
		label: "dashboard.group.project",
		icon: "kanban",
		sections: ["roadmap", "translations", "theme"]
	},
	{
		id: "manage",
		label: "dashboard.group.manage",
		icon: "shield",
		sections: ["activity", "team", "deleted"]
	}
];

export type NavEntry =
	{ kind: "link"; section: Section } | { kind: "group"; group: Group; sections: Section[] };

/** What the nav shows this person: plain links first, then the groups, then the trailing links (Docs); a group
 *  left with one page is a plain link. */
export function navTree(role: Role | null | undefined, translator = false): NavEntry[] {
	const visible = visibleSections(role, translator);
	const grouped = new Set(GROUPS.flatMap((g) => g.sections));
	const entries: NavEntry[] = visible
		.filter((s) => !grouped.has(s.id) && !TRAILING.includes(s.id))
		.map((section) => ({ kind: "link", section }));
	for (const group of GROUPS) {
		const sections = visible.filter((s) => group.sections.includes(s.id));
		if (sections.length === 1) entries.push({ kind: "link", section: sections[0] });
		else if (sections.length > 1) entries.push({ kind: "group", group, sections });
	}
	for (const section of visible)
		if (TRAILING.includes(section.id)) entries.push({ kind: "link", section });
	return entries;
}

/** The group holding the page at `pathname`, if any. */
export function groupOf(pathname: string): GroupId | null {
	const section = sectionAt(pathname);
	return GROUPS.find((g) => section && g.sections.includes(section.id))?.id ?? null;
}

const PHONE_TABS: SectionId[] = ["players", "skins", "requests"];

/**
 * The phone bar's section tabs, before "You". Home sits in the middle when the bar (You
 * included) has an odd number of tabs, first otherwise. With none of the usual tabs, every
 * visible section (a Translator's Translations).
 */
export function phoneTabs(role: Role | null | undefined, translator = false): Section[] {
	const visible = visibleSections(role, translator);
	const home = visible.find((s) => s.id === "home");
	const others = visible.filter((s) => PHONE_TABS.includes(s.id));
	if (!home) return others.length > 0 ? others : visible;
	const total = others.length + 2;
	const at = total % 2 === 1 ? Math.floor(total / 2) : 0;
	return [...others.slice(0, at), home, ...others.slice(at)];
}
