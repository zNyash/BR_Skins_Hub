import { HOUR, browserCache } from "$lib/browser-cache";
import { publicSkins } from "$lib/kept-list.svelte";

// Not a server load: the browser always waits for those, even on Back.
export async function load({ depends, fetch, parent, setHeaders }) {
	depends("app:skins");
	const [skins, { user }] = await Promise.all([publicSkins.load(fetch), parent()]);
	if (!user) setHeaders(browserCache(HOUR));
	return { skins };
}
