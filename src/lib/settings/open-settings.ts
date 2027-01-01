// No UI imports here: the menus load this, and the window's code must stay out of their bundle.
import { pushState, replaceState } from "$app/navigation";
import { page } from "$app/state";
import { currentUrl } from "$lib/page-url.svelte";
import { themeEditor } from "$lib/theme/theme-editor-state.svelte";
import { availableSection, settingsUrl, type SettingsSection } from "./settings-url";

const LAST_SECTION_KEY = "brskins:settings-section";

// Phones open on the section list when the window comes from the Settings button; a link with
// ?settings= (or coming back to it) shows that section.
let startOnList = false;
let windowCode: Promise<typeof import("./settings-window.svelte")> | null = null;

function savedSection(): string | null {
	try {
		return localStorage.getItem(LAST_SECTION_KEY);
	} catch {
		return null;
	}
}

export function rememberSection(section: SettingsSection) {
	try {
		localStorage.setItem(LAST_SECTION_KEY, section);
	} catch {
		// Private mode or blocked storage: the window opens on its first section next time.
	}
}

export function takeStartOnList(): boolean {
	const wanted = startOnList;
	startOnList = false;
	return wanted;
}

// Only this page's query string changes; there's no route to resolve().
/* eslint-disable svelte/no-navigation-without-resolve */

/** Opens the window on one section, like a ?settings= link (the links card's Edit links). */
export function openSettingsAt(section: SettingsSection) {
	pushState(settingsUrl(currentUrl(), section), {
		...page.state,
		settings: section,
		settingsOpened: true
	});
}

/**
 * The Settings button: opens the window on the last section used in this browser. While the
 * theme sheet is open the window waits under it, so the button brings the sheet back instead.
 */
export function openSettings() {
	if (themeEditor.open) {
		themeEditor.minimized = false;
		return;
	}
	startOnList = true;
	const hasPage = Boolean(page.data.user?.player_id);
	openSettingsAt(availableSection(savedSection(), hasPage));
}

export function closeSettings() {
	if (page.state.settingsOpened) history.back();
	else replaceState(settingsUrl(currentUrl(), null), { settings: null });
}
/* eslint-enable svelte/no-navigation-without-resolve */

/** Fetches the window's code. Remembers the promise, and forgets it if it fails so it can be retried. */
export function loadSettingsWindow(): Promise<typeof import("./settings-window.svelte")> {
	windowCode ??= import("./settings-window.svelte").catch((error) => {
		windowCode = null;
		throw error;
	});
	return windowCode;
}

/** Fetches the code ahead of a likely click. A failure is reported when the window is opened. */
export function preloadSettingsWindow() {
	loadSettingsWindow().catch(() => {});
}
