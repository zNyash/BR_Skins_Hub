import { error, type RequestEvent } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { hasPermission, requirePermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import { tRequest } from "$lib/i18n/server";

/**
 * Admins upload any .osk; a moderator only for a request that is still waiting, so the Drive
 * folder can't be used as free storage.
 */
export async function requireOskUploader(event: RequestEvent, requestId: string | undefined) {
	const user = requirePermission(event, "requests.handle");
	if (hasPermission(event.locals, "content.edit")) return;
	if (!requestId) error(403, tRequest()("errors.access.denied"));
	const pending = await queryAsServer(api.skinRequests.exists, {
		actor_osu_id: user.osu_id,
		id: requestId
	});
	if (!pending) error(404, tRequest()("errors.request.not_found"));
}
