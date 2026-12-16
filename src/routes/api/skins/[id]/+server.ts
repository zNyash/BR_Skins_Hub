import * as v from "valibot";
import { api } from "$convex/_generated/api";
import type { Id } from "$convex/_generated/dataModel";
import { requirePermission } from "$lib/server/auth";
import { convex, mutateAsServer, queryAsServer } from "$lib/server/convex";
import { trashDriveFile } from "$lib/server/drive";
import { convexId, httpUrl, previewHashes, tags, trimmedString } from "$lib/server/schemas";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const SkinBody = v.object({
	name: trimmedString,
	author: v.optional(v.pipe(v.string(), v.trim())),
	download_url: httpUrl,
	preview_images: v.array(httpUrl),
	preview_hashes: v.optional(previewHashes),
	tags: v.optional(tags),
	player_ids: v.optional(v.array(convexId))
});

/** Every skin's download link, deleted ones included, so a .osk still in use is never trashed. */
const skinLinks = () => queryAsServer(api.skins.downloadLinks, {});

export const PATCH: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.edit");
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
	const admin = requirePermission(event, "content.delete");
	// A soft delete: the .osk and images stay until the Owner deletes it for good.
	await mutateAsServer(api.skins.remove, { actor_osu_id: admin.osu_id, id: event.params.id });
	return new Response(null, { status: 204 });
};
