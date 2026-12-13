import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { setupIgnoreBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, setupIgnoreBody);

	await mutateAsServer(api.setupLinks.ignoreCards, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, setupIgnoreBody);

	await mutateAsServer(api.setupLinks.unignoreCards, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};
