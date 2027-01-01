import { SvelteURL } from "svelte/reactivity";
import { mergeDictionary } from "$lib/i18n/core";
import type { ProfileTab } from "../profile-tabs";

export const fakePage = {
	url: new SvelteURL("http://localhost/player/1?tab=skins"),
	state: {} as App.PageState,
	data: {
		locale: "en",
		dict: mergeDictionary("en", []),
		// A player with no saved color and no theme.
		page_look: { hue: null, chroma: 1, theme: null },
		page_theme: null
	}
};
export const navigation = $state({ cancelled: false });

export function fakeOpenTab(tab: ProfileTab) {
	if (navigation.cancelled) return;
	fakePage.url.searchParams.set("tab", tab);
}
