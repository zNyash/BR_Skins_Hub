import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { translationLocaleBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

// Reset to the repo text. Works for keys the site no longer has too, to clear unused fixes.
export const DELETE: RequestHandler = async (event) => {
	const user = requirePermission(event, "translations.edit");
	const body = await parseBody(event.request, translationLocaleBody);
	await mutateAsServer(api.translations.reset, {
		...body,
		key: event.params.key,
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
