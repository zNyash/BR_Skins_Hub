import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { translationRestoreBody } from "$lib/server/schemas";
import { repoLines } from "../../translations.server";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const user = requirePermission(event, "translations.edit");
	const body = await parseBody(event.request, translationRestoreBody);
	const key = event.params.key;
	await mutateAsServer(api.translations.restore, {
		...body,
		...repoLines(key),
		key,
		actor_osu_id: user.osu_id
	});
	return new Response(null, { status: 204 });
};
