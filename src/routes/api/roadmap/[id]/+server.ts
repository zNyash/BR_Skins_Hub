import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import { UpdateBody, toCardId } from "../body";
import type { RequestHandler } from "./$types";

export const PATCH: RequestHandler = async (event) => {
	const admin = requirePermission(event, "roadmap.edit");
	const patch = await parseBody(event.request, UpdateBody);
	await mutateAsServer(api.roadmap.update, {
		patch,
		actor_osu_id: admin.osu_id,
		id: toCardId(event.params.id)
	});
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "roadmap.edit");
	await mutateAsServer(api.roadmap.remove, {
		actor_osu_id: admin.osu_id,
		id: toCardId(event.params.id)
	});
	return new Response(null, { status: 204 });
};
