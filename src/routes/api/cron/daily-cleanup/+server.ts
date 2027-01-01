import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { env } from "$env/dynamic/private";
import { timingSafeEqual } from "node:crypto";
import { mutateAsServer } from "$lib/server/convex";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import type { RequestHandler } from "./$types";

/**
 * Vercel Cron, daily (vercel.json): deletes for good the pages their players deleted 60+ days ago,
 * and the request screenshots that were uploaded but never sent. Here rather than a Convex cron
 * because the screenshots live on UploadThing, which only this side can trash. Vercel sends `Authorization: Bearer $CRON_SECRET`; nothing else gets in.
 */
function fromVercel(request: Request): boolean {
	if (!env.CRON_SECRET) return false;
	const given = Buffer.from(request.headers.get("authorization") ?? "");
	const expected = Buffer.from(`Bearer ${env.CRON_SECRET}`);
	return given.length === expected.length && timingSafeEqual(given, expected);
}

export const GET: RequestHandler = async ({ request }) => {
	if (!fromVercel(request)) return new Response(null, { status: 401 });
	const pages = await mutateAsServer(api.deleted.purgeExpiredSelfDeleted, {});
	await deleteUploadThingImages(pages.images);
	const uploads = await mutateAsServer(api.skinRequests.purgeUnsentUploads, {});
	await deleteUploadThingImages(uploads);
	return json({ pages: pages.count, uploads: uploads.length });
};
