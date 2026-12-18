import * as v from "valibot";
import { api } from "$convex/_generated/api";
import type { Id } from "$convex/_generated/dataModel";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { requiredHue, themeBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const ThemeBody = v.object({
	theme: themeBody,
	hue: requiredHue,
	copyable: v.boolean("must be true or false")
});

export const PUT: RequestHandler = async (event) => {
	const admin = requirePermission(event, "themes.edit");
	const body = await parseBody(event.request, ThemeBody);

	await mutateAsServer(api.themes.saveFor, {
		...body,
		actor_osu_id: admin.osu_id,
		player_id: event.params.id as Id<"players">
	});
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "themes.edit");
	await mutateAsServer(api.themes.removeFor, {
		actor_osu_id: admin.osu_id,
		player_id: event.params.id as Id<"players">
	});
	return new Response(null, { status: 204 });
};
