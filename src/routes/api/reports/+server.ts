import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { reportBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const staff = requirePermission(event, "reports.file");
	const body = await parseBody(event.request, reportBody);
	await mutateAsServer(api.reports.file, { ...body, actor_osu_id: staff.osu_id });
	return new Response(null, { status: 204 });
};
