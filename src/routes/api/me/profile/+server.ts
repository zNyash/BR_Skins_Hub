import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import {
	bio,
	chromaScale,
	description,
	hue,
	playerLinks,
	storedLinks,
	tabOrder
} from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const ProfileBody = v.object({
	description: v.optional(description),
	bio: v.optional(bio),
	links: v.optional(playerLinks),
	links_base: v.optional(storedLinks),
	tab_order: v.optional(tabOrder),
	hue,
	chroma_scale: v.optional(chromaScale)
});

export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, ProfileBody);

	// The session's id goes last so nothing in the body could ever override it.
	await mutateAsServer(api.players.updateOwnProfile, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
