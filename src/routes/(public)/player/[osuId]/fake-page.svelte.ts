import { SvelteURL } from "svelte/reactivity";
import { mergeDictionary } from "$lib/i18n/core";
import type { TabId } from "./profile-tabs";

export const fakePage = {
	url: new SvelteURL("http://localhost/player/1?tab=skins"),
	data: { locale: "en", dict: mergeDictionary("en", []) }
};
export const navigation = $state({ cancelled: false });

export function fakeOpenTab(tab: TabId) {
	if (navigation.cancelled) return;
	fakePage.url.searchParams.set("tab", tab);
}
