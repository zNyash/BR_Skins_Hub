import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { deletedTable } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const RestoreBody = v.object({ table: deletedTable, id: v.string() });

export const POST: RequestHandler = async (event) => {
	const owner = requirePermission(event, "deleted.manage");
	const body = await parseBody(event.request, RestoreBody);
	await mutateAsServer(api.deleted.restore, { ...body, actor_osu_id: owner.osu_id });
	return new Response(null, { status: 204 });
};
