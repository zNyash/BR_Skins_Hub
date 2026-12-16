import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { MAX_REASON } from "$convex/lib/skinRequests";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const DeclineBody = v.object({
	reason: v.optional(v.pipe(v.string(), v.trim(), v.maxLength(MAX_REASON)))
});

export const POST: RequestHandler = async (event) => {
	const staff = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, DeclineBody);

	const images = await mutateAsServer(api.skinRequests.decline, {
		...body,
		id: event.params.id,
		actor_osu_id: staff.osu_id
	});
	await deleteUploadThingImages(images);
	return new Response(null, { status: 204 });
};
