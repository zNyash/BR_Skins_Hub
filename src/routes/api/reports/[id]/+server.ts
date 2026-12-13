import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { reportDecision } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

/** Resolve or dismiss an open report. */
export const PATCH: RequestHandler = async (event) => {
	const admin = requirePermission(event, "reports.review");
	const body = await parseBody(event.request, reportDecision);
	await mutateAsServer(api.reports.decide, {
		...body,
		id: event.params.id,
		actor_osu_id: admin.osu_id
	});
	return new Response(null, { status: 204 });
};
