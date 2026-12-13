import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { osuId } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const SetBody = v.object({
	osu_id: osuId,
	role: v.picklist(["admin", "moderator"], "must be admin or moderator")
});
const RemoveBody = v.object({ osu_id: osuId });

export const POST: RequestHandler = async (event) => {
	const owner = requirePermission(event, "team.manage");
	const body = await parseBody(event.request, SetBody);
	await mutateAsServer(api.roles.setRole, { ...body, actor_osu_id: owner.osu_id });
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const owner = requirePermission(event, "team.manage");
	const body = await parseBody(event.request, RemoveBody);
	await mutateAsServer(api.roles.removeRole, { ...body, actor_osu_id: owner.osu_id });
	return new Response(null, { status: 204 });
};
