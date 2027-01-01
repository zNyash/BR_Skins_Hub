import type { TKey } from "$lib/i18n/dict";

export type SettingsSection = "links" | "visibility" | "colors" | "appearance" | "sessions";

type SettingsGroup = {
	/** Left out when the section names say it all. */
	label?: TKey;
	sections: readonly { id: SettingsSection; label: TKey; icon: string }[];
};

const PAGE_GROUP: SettingsGroup = {
	label: "profile.settings.group.page",
	sections: [
		{ id: "links", label: "profile.settings.section.links", icon: "link" },
		{ id: "visibility", label: "profile.settings.section.visibility", icon: "eye" },
		{ id: "colors", label: "profile.settings.section.colors", icon: "palette" }
	]
};

const ACCOUNT_GROUP: SettingsGroup = {
	sections: [
		{ id: "appearance", label: "profile.settings.section.appearance", icon: "sun-moon" },
		{ id: "sessions", label: "profile.settings.section.sessions", icon: "monitor" }
	]
};

/** The sidebar's groups. Without a player page, only the sections that don't need one. */
export function settingsGroups(hasPage: boolean): readonly SettingsGroup[] {
	if (hasPage) return [PAGE_GROUP, ACCOUNT_GROUP];
	return [ACCOUNT_GROUP];
}

/** The first section stands in for one that's unknown or not available. */
export function availableSection(value: string | null, hasPage: boolean): SettingsSection {
	const ids = settingsGroups(hasPage).flatMap((g) => g.sections.map((s) => s.id));
	return ids.find((id) => id === value) ?? ids[0];
}

/**
 * The open section. Shallow routing updates `page.state` but not `page.url`, so the state wins
 * (a `null` there means closed). Otherwise read `?settings=`.
 */
export function openSection(
	state: App.PageState,
	url: URL,
	hasPage: boolean
): SettingsSection | null {
	if (state.settings === null) return null;
	const value = state.settings ?? url.searchParams.get("settings");
	if (value === null) return null;
	return availableSection(value, hasPage);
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
