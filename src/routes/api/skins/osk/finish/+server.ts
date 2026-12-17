import { json } from "@sveltejs/kit";
import * as v from "valibot";
import { getDrive } from "$lib/server/drive";
import { convexId, trimmedString } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import { requireOskUploader } from "../access";
import type { RequestHandler } from "./$types";

const FinishBody = v.object({ file_id: trimmedString, request_id: v.optional(convexId) });

export const POST: RequestHandler = async (event) => {
	const { file_id, request_id } = await parseBody(event.request, FinishBody);
	await requireOskUploader(event, request_id);
	return json({ download_url: await getDrive().publish(file_id) });
};
