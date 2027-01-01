import * as v from "valibot";
import { api } from "$convex/_generated/api";
import type { Id } from "$convex/_generated/dataModel";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import {
	badges,
	bio,
	description,
	hue,
	playerLinks,
	playerSkins,
	tags,
	trimmedString
} from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const PlayerBody = v.object({
	name: v.optional(trimmedString),
	cover_url: v.optional(v.pipe(v.string(), v.trim())),
	hue,
	description: v.optional(description),
	bio: v.optional(bio),
	previous_usernames: v.optional(
		v.pipe(
			v.array(v.pipe(v.string(), v.trim())),
			v.transform((names) => names.filter(Boolean))
		)
	),
	links: v.optional(playerLinks),
	tags: v.optional(tags),
	badges: v.optional(badges),
	skins: v.optional(playerSkins)
});

export const PATCH: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.edit");
	const { skins, ...fields } = await parseBody(event.request, PlayerBody);
	// The draft only sends badges when they changed; giving them is the Owner's call.
	if (fields.badges !== undefined) requirePermission(event, "badges.give");

	await mutateAsServer(api.players.update, {
		...fields,
		skins: skins?.map((s) => ({ ...s, id: s.id as Id<"skins"> })),
		actor_osu_id: admin.osu_id,
		id: event.params.id
	});
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.delete");
	await mutateAsServer(api.players.remove, { actor_osu_id: admin.osu_id, id: event.params.id });
	return new Response(null, { status: 204 });
};
