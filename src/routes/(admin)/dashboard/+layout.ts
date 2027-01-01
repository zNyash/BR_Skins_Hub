import { error } from "@sveltejs/kit";
import { translate } from "$lib/i18n/core";
import { CatalogFailed, dashboardLists, NO_LISTS, openDashboardLists } from "./kept-lists.svelte";

// The lists are kept in the browser, which the server can't read: a reload opens from them too.
export const ssr = false;

export async function load({ data, fetch, parent }) {
	// A Translator with no role only uses Translations: no staff data for them.
	if (!data.staff) return { ...data, lists: NO_LISTS };
	try {
		await openDashboardLists(data.viewer, fetch);
	} catch (e) {
		if (!(e instanceof CatalogFailed)) throw e;
		const { dict, locale } = await parent();
		error(e.status, translate(dict, locale, "dashboard.catalog_failed"));
	}
	return { ...data, lists: dashboardLists };
}
