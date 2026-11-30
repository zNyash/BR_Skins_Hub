import { api } from "$convex/_generated/api";
import { requireAdmin } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requireAdmin(event);
	await mutateAsServer(api.devices.requestSync, { actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};
