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

export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	const { skin_ids } = await parseBody(event.request, SkinOrderBody);

	await mutateAsServer(api.players.reorderOwnSkins, {
		skin_ids: skin_ids as Id<"skins">[],
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};

const SkinBody = v.object({ skin_id: convexId });

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	const { skin_id } = await parseBody(event.request, SkinBody);

	await mutateAsServer(api.players.addOwnSkin, {
		skin_id: skin_id as Id<"skins">,
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	const { skin_id } = await parseBody(event.request, SkinBody);

	await mutateAsServer(api.players.removeOwnSkin, {
		skin_id: skin_id as Id<"skins">,
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
