import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { osuId } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const CopyBody = v.object({ osu_id: osuId });

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	const { osu_id } = await parseBody(event.request, CopyBody);

	await mutateAsServer(api.themes.copy, { actor_osu_id: user.osu_id, from_osu_id: osu_id });
	return new Response(null, { status: 204 });
};
