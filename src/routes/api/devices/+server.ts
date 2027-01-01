import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { requirePermission, requireUser } from "$lib/server/auth";
import { convex, mutateAsServer } from "$lib/server/convex";
import { deviceType } from "$lib/server/schemas";
import { parseBody, parseParam } from "$lib/server/validation";
import { DeviceBody } from "./body";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async (event) => {
	requireUser(event);
	const type = parseParam(event.url.searchParams.get("type"), deviceType, "type");

	return json(await convex.query(api.devices.listByType, { type }));
};

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, DeviceBody);

	const id = await mutateAsServer(api.devices.upsert, { ...body, actor_osu_id: admin.osu_id });
	return json({ id }, { status: 201 });
};
