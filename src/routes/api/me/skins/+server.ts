import * as v from "valibot";
import { api } from "$convex/_generated/api";
import type { Id } from "$convex/_generated/dataModel";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { convexId } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const SkinOrderBody = v.object({
	skin_ids: v.pipe(v.array(convexId), v.maxLength(500, "must have at most 500 skins"))
});

/** The logged-in player's own skin order. Who they are comes from the session, never the body. */
export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	const { skin_ids } = await parseBody(event.request, SkinOrderBody);

	await mutateAsServer(api.players.reorderOwnSkins, {
		skin_ids: skin_ids as Id<"skins">[],
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
