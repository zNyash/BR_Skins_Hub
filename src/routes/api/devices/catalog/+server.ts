import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { convex } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

/** The whole catalog and the last OTD sync, for the dashboard's device load. */
export const GET: RequestHandler = async (event) => {
	requirePermission(event, "requests.handle");
	const [devices, device_sync] = await Promise.all([
		convex.query(api.devices.list, {}),
		convex.query(api.devices.lastSync, {})
	]);
	return json({ devices, device_sync });
};
