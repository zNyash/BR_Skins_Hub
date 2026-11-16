import { api } from "$convex/_generated/api";
import { requireAdmin } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { setupIgnoreBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

/** Dashboard: hide players' cards from "Setups to link" until they save them again. */
export const POST: RequestHandler = async (event) => {
	const admin = requireAdmin(event);
	const body = await parseBody(event.request, setupIgnoreBody);

	await mutateAsServer(api.setupLinks.ignoreCards, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requireAdmin(event);
	const body = await parseBody(event.request, setupIgnoreBody);

	await mutateAsServer(api.setupLinks.unignoreCards, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};
