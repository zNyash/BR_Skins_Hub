import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import { GroupBody, toCardId } from "../../body";
import type { RequestHandler } from "./$types";

/** Drops this card onto `target`; answers with the feature it ended up in. */
export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "roadmap.edit");
	const body = await parseBody(event.request, GroupBody);
	const feature = await mutateAsServer(api.roadmap.group, {
		...body,
		actor_osu_id: admin.osu_id,
		dragged: toCardId(event.params.id)
	});
	return json({ feature });
};
