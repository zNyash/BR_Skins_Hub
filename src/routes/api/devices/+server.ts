import { error, json } from "@sveltejs/kit";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { tRequest } from "$lib/i18n/server";
import { requirePermission, requireUser } from "$lib/server/auth";
import { convex, mutateAsServer } from "$lib/server/convex";
import { deviceType } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import { DeviceBody } from "./body";
import type { RequestHandler } from "./$types";

export const GET: RequestHandler = async (event) => {
	requireUser(event);
	const parsed = v.safeParse(deviceType, event.url.searchParams.get("type"));
	if (!parsed.success) {
		error(
			400,
			tRequest()("errors.invalid_field", { field: "type", problem: parsed.issues[0].message })
		);
	}

	return json(await convex.query(api.devices.listByType, { type: parsed.output }));
};

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, DeviceBody);

	const id = await mutateAsServer(api.devices.upsert, { ...body, actor_osu_id: admin.osu_id });
	return json({ id }, { status: 201 });
};
