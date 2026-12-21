import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { reportBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, reportBody);
	await mutateAsServer(api.reports.file, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
