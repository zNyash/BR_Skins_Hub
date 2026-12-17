import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { trashDriveFile } from "$lib/server/drive";
import { httpUrl, previewHashes, tags, trimmedString } from "$lib/server/schemas";
import { skinLinks } from "$lib/server/skin-links";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const ApproveBody = v.object({
	name: trimmedString,
	author: v.optional(v.pipe(v.string(), v.trim())),
	download_url: httpUrl,
	preview_images: v.array(httpUrl),
	preview_hashes: v.optional(previewHashes),
	tags: v.optional(tags)
});

export const POST: RequestHandler = async (event) => {
	const staff = requirePermission(event, "requests.handle");
	const body = await parseBody(event.request, ApproveBody);

	try {
		const { download_url, ...fields } = body;
		const { skin_id, unused_images } = await mutateAsServer(api.skinRequests.approve, {
			...fields,
			sources: [{ url: download_url }],
			id: event.params.id,
			actor_osu_id: staff.osu_id
		});
		await deleteUploadThingImages(unused_images);
		return Response.json({ skin_id }, { status: 201 });
	} catch (e) {
		// The reviewer's .osk is already on Drive; a lost race or a refused request must not orphan it.
		await skinLinks()
			.then((links) => trashDriveFile(body.download_url, links))
			.catch((cleanupError) => console.error("[skin-requests] failed to trash .osk", cleanupError));
		throw e;
	}
};
