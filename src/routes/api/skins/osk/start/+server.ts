import { json } from "@sveltejs/kit";
import * as v from "valibot";
import { getDrive } from "$lib/server/drive";
import { convexId, oskSize, trimmedString } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import { requireOskUploader } from "../access";
import type { RequestHandler } from "./$types";

const StartBody = v.object({
	file_name: trimmedString,
	size: oskSize,
	skin_name: v.string(),
	request_id: v.optional(convexId)
});

/** Opens a Google Drive upload for a .osk; the browser then sends the file straight to `upload_url`. */
export const POST: RequestHandler = async (event) => {
	const body = await parseBody(event.request, StartBody);
	await requireOskUploader(event, body.request_id);

	const upload_url = await getDrive().startUpload({
		fileName: body.file_name,
		size: body.size,
		skinName: body.skin_name,
		origin: event.url.origin
	});
	return json({ upload_url });
};
