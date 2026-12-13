import { error } from "@sveltejs/kit";
import type { Doc } from "$convex/_generated/dataModel";
import { translate } from "$lib/i18n/core";

// Devices load on their own, apart from +layout.server.ts, so saving a device (invalidating
// "app:devices") reloads only the catalog, not the players and skins with it.
export async function load({ data, fetch, depends, parent }) {
	depends("app:devices");
	if (!data.staff) return { ...data, devices: [] as Doc<"devices">[], device_sync: null };
	const res = await fetch("/api/devices/catalog");
	if (!res.ok) {
		const { dict, locale } = await parent();
		error(res.status, translate(dict, locale, "dashboard.catalog_failed"));
	}
	const catalog = (await res.json()) as {
		devices: Doc<"devices">[];
		device_sync: Doc<"deviceSync"> | null;
	};
	return { ...data, ...catalog };
}
