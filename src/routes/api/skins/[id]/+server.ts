import * as v from "valibot";
import { api } from "$convex/_generated/api";
import type { Id } from "$convex/_generated/dataModel";
import { requirePermission } from "$lib/server/auth";
import { convex, mutateAsServer } from "$lib/server/convex";
import { trashDriveFile } from "$lib/server/drive";
import { linksOf } from "$convex/lib/sources";
import {
	convexId,
	httpUrl,
	previewHashes,
	skinSources,
	tags,
	trimmedString
} from "$lib/server/schemas";
import { skinLinks } from "$lib/server/skin-links";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const SkinBody = v.object({
	name: trimmedString,
	author: v.optional(v.pipe(v.string(), v.trim())),
	sources: skinSources,
	extras: v.optional(v.object({ url: httpUrl })),
	preview_images: v.array(httpUrl),
	preview_hashes: v.optional(previewHashes),
	tags: v.optional(tags),
	player_ids: v.optional(v.array(convexId))
});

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
	// A removed .osk goes to the Drive trash, unless this or another skin still links to it.
	const saved = new Set(
		[...fields.sources, ...(fields.extras ? [fields.extras] : [])].map((s) => s.url)
	);
	const removed = before ? linksOf(before).filter((url) => !saved.has(url)) : [];
	if (removed.length > 0) {
		const links = await skinLinks();
		for (const url of removed) await trashDriveFile(url, links);
	}

	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.delete");
	// A soft delete: the .osk and images stay until the Owner deletes it for good.
	await mutateAsServer(api.skins.remove, { actor_osu_id: admin.osu_id, id: event.params.id });
	return new Response(null, { status: 204 });
};
