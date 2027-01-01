import { page } from "$app/state";
import { currentUrl } from "$lib/page-url.svelte";
import { openSection, type SettingsSection } from "./settings-url";

export function currentSection(): SettingsSection | null {
	const user = page.data.user;
	if (!user) return null;
	return openSection(page.state, currentUrl(), Boolean(user.player_id));
}
