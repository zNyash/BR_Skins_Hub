import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { osuId } from "$lib/server/schemas";
import { parseParam } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

/** The Owner ends all of someone's sessions. */
export const DELETE: RequestHandler = async (event) => {
	const user = requirePermission(event, "sessions.end");
	const target = parseParam(Number(event.params.osuId), osuId, "osuId");
	await mutateAsServer(api.sessions.endAllOf, { osu_id: target, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
