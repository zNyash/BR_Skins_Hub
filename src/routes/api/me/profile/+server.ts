import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { bio, description, hue, playerLinks, tabOrder } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const ProfileBody = v.object({
	description: v.optional(description),
	bio: v.optional(bio),
	links: v.optional(playerLinks),
	tab_order: v.optional(tabOrder),
	hue
});

/** The logged-in player editing their own page. Who they are comes from the session, never the body. */
export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, ProfileBody);

	// The session's id goes last so nothing in the body could ever override it.
	await mutateAsServer(api.players.updateOwnProfile, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
