import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { setupLinkBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, setupLinkBody);

	await mutateAsServer(api.setupLinks.link, { ...body, actor_osu_id: admin.osu_id });
	return new Response(null, { status: 204 });
};
