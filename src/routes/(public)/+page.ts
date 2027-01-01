import { HOUR, browserCache } from "$lib/browser-cache";
import { publicPlayers } from "$lib/kept-list.svelte";

// Not a server load: the browser always waits for those, even on Back.
export async function load({ fetch, parent, setHeaders }) {
	const [players, { user }] = await Promise.all([publicPlayers.load(fetch), parent()]);
	if (!user) setHeaders(browserCache(HOUR));
	return { players };
}
