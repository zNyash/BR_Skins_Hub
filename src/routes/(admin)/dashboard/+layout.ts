import { error } from "@sveltejs/kit";
import type { Doc } from "$convex/_generated/dataModel";

// Devices load on their own, apart from +layout.server.ts, so saving a device (invalidating
// "app:devices") reloads only the catalog, not the players and skins with it.
export async function load({ data, fetch, depends }) {
	depends("app:devices");
	if (!data.staff) return { ...data, devices: [] as Doc<"devices">[], device_sync: null };
	const res = await fetch("/api/devices/catalog");
	if (!res.ok) error(res.status, "Couldn't load the device catalog");
	const catalog = (await res.json()) as {
		devices: Doc<"devices">[];
		device_sync: Doc<"deviceSync"> | null;
	};
	return { ...data, ...catalog };
}
