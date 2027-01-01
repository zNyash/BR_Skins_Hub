import type { TKey } from "$lib/i18n/dict";

export type SettingsSection = "links" | "visibility" | "appearance" | "sessions";

export const SETTINGS_GROUPS: readonly {
	/** Left out for a group of one section, whose own name says it all. */
	label?: TKey;
	sections: readonly { id: SettingsSection; label: TKey; icon: string }[];
}[] = [
	{
		label: "profile.settings.group.page",
		sections: [
			{ id: "links", label: "profile.settings.section.links", icon: "link" },
			{ id: "visibility", label: "profile.settings.section.visibility", icon: "eye" }
		]
	},
	{
		sections: [{ id: "appearance", label: "profile.settings.section.appearance", icon: "palette" }]
	},
	{
		sections: [{ id: "sessions", label: "profile.settings.section.sessions", icon: "monitor" }]
	}
];

const SECTION_IDS = SETTINGS_GROUPS.flatMap((g) => g.sections.map((s) => s.id));

/**
 * The open section. Shallow routing updates `page.state` but not `page.url`, so the state wins
 * (a `null` there means closed). Otherwise read `?settings=`; an unknown value opens the first section.
 */
export function openSection(state: App.PageState, url: URL): SettingsSection | null {
	if (state.settings !== undefined) return state.settings;
	const value = url.searchParams.get("settings");
	if (value === null) return null;
	return SECTION_IDS.find((id) => id === value) ?? SECTION_IDS[0];
}

/** The address with `?settings=` set or removed, and the old `tab=settings` dropped (other tabs stay). */
export function settingsUrl(url: URL, section: SettingsSection | null): URL {
	const next = new URL(url);
	if (next.searchParams.get("tab") === "settings") next.searchParams.delete("tab");
	if (section === null) next.searchParams.delete("settings");
	else next.searchParams.set("settings", section);
	return next;
}

/** `?tab=settings` (the old Settings tab) becomes the window on its first section. */
export function legacySettingsRedirect(url: URL): URL | null {
	if (url.searchParams.get("tab") !== "settings") return null;
	return settingsUrl(url, "links");
}
