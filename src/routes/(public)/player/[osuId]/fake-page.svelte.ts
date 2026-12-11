import { SvelteURL } from "svelte/reactivity";
import type { TabId } from "./profile-tabs";

export const fakePage = { url: new SvelteURL("http://localhost/player/1?tab=skins"), data: {} };
export const navigation = $state({ cancelled: false });

export function fakeOpenTab(tab: TabId) {
	if (navigation.cancelled) return;
	fakePage.url.searchParams.set("tab", tab);
}
