import { json } from "@sveltejs/kit";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { httpUrl, previewHashes, skinSources, tags, trimmedString } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const CreateSkinBody = v.object({
	name: trimmedString,
	author: v.optional(v.pipe(v.string(), v.trim())),
	sources: skinSources,
	extras: v.optional(v.object({ url: httpUrl })),
	preview_images: v.optional(v.array(httpUrl), []),
	preview_hashes: v.optional(previewHashes),
	tags: v.optional(tags)
});

export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.edit");
	const body = await parseBody(event.request, CreateSkinBody);

	const id = await mutateAsServer(api.skins.upsert, { ...body, actor_osu_id: admin.osu_id });
	return json({ id }, { status: 201 });
};
