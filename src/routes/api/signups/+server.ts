import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const SignupsBody = v.object({
	auto_profiles: v.optional(v.boolean()),
	logins: v.optional(v.boolean())
});

/** The Owner's Sign-ups switches on the dashboard home. */
export const PATCH: RequestHandler = async (event) => {
	const owner = requirePermission(event, "signups.manage");
	const body = await parseBody(event.request, SignupsBody);
	await mutateAsServer(api.siteSettings.setSignups, { ...body, actor_osu_id: owner.osu_id });
	return new Response(null, { status: 204 });
};
