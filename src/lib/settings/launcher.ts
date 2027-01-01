// The only part of Settings every page loads. The rest is fetched when it's about to be opened.
import { toast } from "svelte-sonner";
import { browser } from "$app/environment";
import { replaceState } from "$app/navigation";
import { page } from "$app/state";
import { t } from "$lib/i18n/t.svelte";
import type { SettingsSection } from "./settings-url";

type SettingsCode = typeof import("./settings-code");

let code: Promise<SettingsCode> | null = null;
let opening = false;

/** Remembers the download, and forgets it if it fails so the next try starts over. */
export function loadSettings(): Promise<SettingsCode> {
	code ??= import("./settings-code").catch((error) => {
		code = null;
		throw error;
	});
	return code;
}

/** Fetches the code ahead of a likely click. A failure is reported when Settings is opened. */
export function preloadSettings() {
	loadSettings().catch(() => {});
}

function reportLoadFailure() {
	toast.error(t("profile.settings.load_failed"), { id: "settings-load" });
}

/** For an address with ?settings= whose window can't load: nothing else could close it. */
export function giveUpOpening() {
	reportLoadFailure();
	const url = new URL(location.href);
	url.searchParams.delete("settings");
	// Only this page's query string changes; there's no route to resolve().
	// eslint-disable-next-line svelte/no-navigation-without-resolve
	replaceState(url, { ...page.state, settings: null });
}

async function openWith(open: (code: SettingsCode) => void) {
	// A second click while the code downloads must not open it twice.
	if (opening) return;
	opening = true;
	try {
		open(await loadSettings());
	} catch {
		reportLoadFailure();
	} finally {
		opening = false;
	}
}

/** The Settings button: opens the window over this page, on the last section used. */
export const openSettings = () => openWith((code) => code.showSettings());

/** Opens the window over this page on one section. */
export const openSettingsAt = (section: SettingsSection) =>
	openWith((code) => code.showSettingsAt(section));

/** Someone signed in has Settings open here. Which section that is, the window decides. */
export function settingsOpen(): boolean {
	if (!page.data.user) return false;
	const { settings } = page.state;
	if (settings !== undefined) return settings !== null;
	// The address bar, not page.url: reloading data after a save empties page.state, and page.url
	// never had the ?settings= that shallow routing added.
	const search = browser ? location.search : page.url.search;
	return new URLSearchParams(search).has("settings");
}
