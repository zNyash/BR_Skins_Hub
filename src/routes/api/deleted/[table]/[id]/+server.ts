import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { trashDriveFile } from "$lib/server/drive";
import { deletedTable } from "$lib/server/schemas";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseParam } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

/** Delete for good: the old hard delete, files included. Only from the Owner's Deleted page. */
export const DELETE: RequestHandler = async (event) => {
	const owner = requirePermission(event, "deleted.manage");
	const table = parseParam(event.params.table, deletedTable, "table");

	const { images, download_urls } = await mutateAsServer(api.deleted.purge, {
		table,
		id: event.params.id,
		actor_osu_id: owner.osu_id
	});
	await deleteUploadThingImages(images);
	if (download_urls.length > 0) {
		// Another skin may link the same .osk, a deleted one included; those links keep it.
		const links = await queryAsServer(api.skins.downloadLinks, {});
		for (const url of download_urls) await trashDriveFile(url, links);
	}
	return new Response(null, { status: 204 });
};
