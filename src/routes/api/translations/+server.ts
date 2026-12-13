import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { translationBody } from "$lib/server/schemas";
import { repoLines } from "$lib/server/translations";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const PUT: RequestHandler = async (event) => {
	const user = requirePermission(event, "translations.edit");
	const body = await parseBody(event.request, translationBody);
	await mutateAsServer(api.translations.save, {
		...body,
		...repoLines(body.key),
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
