import { page } from "$app/state";
import { currentUrl } from "$lib/page-url.svelte";
import { themeEditor } from "$lib/theme/theme-editor-state.svelte";
import { openSection, type SettingsSection } from "./settings-url";

export function currentSection(): SettingsSection | null {
	const user = page.data.user;
	if (!user) return null;
	// The address bar, not page.url: reloading data after a save empties page.state, and page.url
	// never had the ?settings= that shallow routing added.
	return openSection(page.state, currentUrl(), Boolean(user.player_id));
}

/** A section is open and the theme editor isn't in its place. */
export function settingsShown(): boolean {
	return currentSection() !== null && !themeEditor.open;
}
