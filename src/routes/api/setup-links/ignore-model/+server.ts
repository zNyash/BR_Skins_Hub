import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { ignoreModelBody, unignoreModelBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, ignoreModelBody);

	await mutateAsServer(api.setupLinks.ignoreModel, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, unignoreModelBody);

	await mutateAsServer(api.setupLinks.unignoreModel, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};
