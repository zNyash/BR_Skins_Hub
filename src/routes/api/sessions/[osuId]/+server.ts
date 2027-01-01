import { error } from "@sveltejs/kit";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { osuId } from "$lib/server/schemas";
import { tRequest } from "$lib/i18n/server";
import type { RequestHandler } from "./$types";

/** The Owner ends all of someone's sessions. */
export const DELETE: RequestHandler = async (event) => {
	const user = requirePermission(event, "sessions.end");
	const target = v.safeParse(osuId, Number(event.params.osuId));
	if (!target.success) {
		const problem = target.issues[0].message;
		error(400, tRequest()("errors.invalid_field", { field: "osuId", problem }));
	}
	await mutateAsServer(api.sessions.endAllOf, { osu_id: target.output, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
