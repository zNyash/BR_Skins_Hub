import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { chromaScale, requiredHue, themeBody } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const ThemeBody = v.object({
	theme: themeBody,
	hue: requiredHue,
	copyable: v.boolean("must be true or false"),
	chroma_scale: v.optional(chromaScale)
});

export const PUT: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, ThemeBody);

	await mutateAsServer(api.themes.saveOwn, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	await mutateAsServer(api.themes.removeOwn, { actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
