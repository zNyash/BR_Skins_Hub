import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import type { RequestHandler } from "./$types";

export const DELETE: RequestHandler = async (event) => {
	const user = requireUser(event);
	const images = await mutateAsServer(api.skinRequests.cancel, {
		id: event.params.id,
		actor_osu_id: user.osu_id
	});
	await deleteUploadThingImages(images);
	return new Response(null, { status: 204 });
};
