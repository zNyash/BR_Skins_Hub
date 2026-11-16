import * as v from "valibot";
import { api } from "$convex/_generated/api";
import type { Id } from "$convex/_generated/dataModel";
import { requireAdmin } from "$lib/server/auth";
import { convex, mutateAsServer } from "$lib/server/convex";
import { trashDriveFile } from "$lib/server/drive";
import { convexId, httpUrl, tags, trimmedString } from "$lib/server/schemas";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const SkinBody = v.object({
	name: trimmedString,
	author: v.optional(v.pipe(v.string(), v.trim())),
	download_url: httpUrl,
	preview_images: v.array(httpUrl),
	tags: v.optional(tags),
	player_ids: v.optional(v.array(convexId))
});

/** Every skin's download link, so a .osk still in use is never trashed. */
async function skinLinks() {
	return (await convex.query(api.skins.list, {})).map((skin) => skin.download_url);
}

/** Saves the skin and who uses it. Removed images (UploadThing) and a replaced .osk (Drive) are cleaned up afterwards. */
export const PATCH: RequestHandler = async (event) => {
	const admin = requireAdmin(event);
	const { player_ids, ...fields } = await parseBody(event.request, SkinBody);

	const before = await convex.query(api.skins.get, { id: event.params.id });
	await mutateAsServer(api.skins.upsert, {
		...fields,
		player_ids: player_ids as Id<"players">[] | undefined,
		actor_osu_id: admin.osu_id,
		id: event.params.id
	});

	const kept = new Set(fields.preview_images);
	await deleteUploadThingImages(before?.preview_images.filter((url) => !kept.has(url)) ?? []);
	// A replaced .osk goes to the Drive trash, unless this or another skin still links to it.
	if (before && before.download_url !== fields.download_url) {
		await trashDriveFile(before.download_url, await skinLinks());
	}

	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requireAdmin(event);
	const { images, download_url } = await mutateAsServer(api.skins.remove, {
		actor_osu_id: admin.osu_id,
		id: event.params.id
	});
	await deleteUploadThingImages(images);
	await trashDriveFile(download_url, await skinLinks());
	return new Response(null, { status: 204 });
};
