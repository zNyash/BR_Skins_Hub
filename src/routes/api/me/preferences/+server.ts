import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const toggle = v.optional(v.boolean("must be true or false"));
const PreferencesBody = v.pipe(
	v.object({ use_my_color: toggle, replace_others: toggle }),
	v.check(
		(b) => b.use_my_color !== undefined || b.replace_others !== undefined,
		"needs use_my_color or replace_others"
	)
);

export const PATCH: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, PreferencesBody);

	await mutateAsServer(api.auth.setPreferences, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
