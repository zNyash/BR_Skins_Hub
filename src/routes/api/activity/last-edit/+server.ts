import { json } from "@sveltejs/kit";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import type { RequestHandler } from "./$types";

const ItemId = v.pipe(v.string(), v.nonEmpty());

/** Who last edited a skin or a device, or null when the log doesn't know. */
export const GET: RequestHandler = async (event) => {
	const staff = requirePermission(event, "content.edit");
	const id = v.safeParse(ItemId, event.url.searchParams.get("id"));
	if (!id.success) return json(null);
	return json(
		await queryAsServer(api.activity.lastEdit, { actor_osu_id: staff.osu_id, id: id.output })
	);
};
