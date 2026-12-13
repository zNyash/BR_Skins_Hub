import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import { CreateBody } from "./body";
import type { RequestHandler } from "./$types";

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "roadmap.edit");
	const body = await parseBody(event.request, CreateBody);
	const id = await mutateAsServer(api.roadmap.create, { ...body, actor_osu_id: admin.osu_id });
	return json({ id }, { status: 201 });
};
