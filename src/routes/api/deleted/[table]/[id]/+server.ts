import { error } from "@sveltejs/kit";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { tRequest } from "$lib/i18n/server";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { trashDriveFile } from "$lib/server/drive";
import { deletedTable } from "$lib/server/schemas";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import type { RequestHandler } from "./$types";

/** Delete for good: the old hard delete, files included. Only from the Owner's Deleted page. */
export const DELETE: RequestHandler = async (event) => {
	const owner = requirePermission(event, "deleted.manage");
	const table = v.safeParse(deletedTable, event.params.table);
	if (!table.success) {
		error(
			400,
			tRequest()("errors.invalid_field", { field: "table", problem: table.issues[0].message })
		);
	}

	const { images, download_urls } = await mutateAsServer(api.deleted.purge, {
		table: table.output,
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
