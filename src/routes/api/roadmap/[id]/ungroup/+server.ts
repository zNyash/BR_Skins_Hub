import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { toCardId } from "../../body";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "roadmap.edit");
	await mutateAsServer(api.roadmap.ungroup, {
		actor_osu_id: admin.osu_id,
		id: toCardId(event.params.id)
	});
	return new Response(null, { status: 204 });
};
