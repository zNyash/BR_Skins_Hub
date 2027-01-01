// Stands in for $app/state in tests; reactive, so changing the state opens or closes the window.
import { SvelteURL } from "svelte/reactivity";

export const fakePage = $state({
	state: {} as App.PageState,
	url: new SvelteURL("http://localhost/") as URL,
	data: {} as Record<string, unknown>
});
