import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { imageUrls } from "$convex/lib/skinRequests";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { requestImages, trimmedString, httpUrl } from "$lib/server/schemas";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const RequestBody = v.object({
	name: trimmedString,
	author: v.optional(v.pipe(v.string(), v.trim())),
	download_url: httpUrl,
	images: requestImages
});

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	const body = await parseBody(event.request, RequestBody);

	try {
		const id = await mutateAsServer(api.skinRequests.create, {
			...body,
			actor_osu_id: user.osu_id
		});
		return Response.json({ id }, { status: 201 });
	} catch (e) {
		// The screenshots were uploaded before the request; a refused one must not leave them behind.
		// Only the sender's own unclaimed uploads are deleted, whatever URLs the body named.
		try {
			const own = await mutateAsServer(api.skinRequests.discardUploads, {
				actor_osu_id: user.osu_id,
				urls: imageUrls(body.images)
			});
			await deleteUploadThingImages(own);
		} catch (cleanupError) {
			console.error("[skin-requests] failed to clean up uploads", cleanupError);
		}
		throw e;
	}
};
