import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.edit");
	await mutateAsServer(api.devices.requestSync, { actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};
