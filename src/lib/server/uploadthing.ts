import { createUploadthing, UploadThingError, UTApi, type FileRouter } from "uploadthing/server";
import { api } from "$convex/_generated/api";
import { can } from "$convex/lib/roles";
import { devUser, readSessionFromRequest } from "./auth";
import { queryAsServer } from "./convex";

export type OurFileRouter = typeof ourFileRouter;

// --- Upload route ---
const f = createUploadthing();

export const ourFileRouter = {
	imageUploader: f({ image: { maxFileSize: "8MB", maxFileCount: 10 } })
		.middleware(async ({ req }) => {
			const user = (await readSessionFromRequest(req)) ?? devUser();
			const role = user && (await queryAsServer(api.roles.roleFor, { osu_id: user.osu_id }));
			if (!can(role, "content.edit")) throw new UploadThingError("You don't have access");
			return {};
		})
		.onUploadComplete(({ file }) => ({ url: file.ufsUrl }))
} satisfies FileRouter;

// --- File cleanup ---
// Current files live on "<app-id>.ufs.sh"; older ones on utfs.io or "*.ufs.uploadthing.com".
const UPLOADTHING_HOSTS = ["ufs.sh", "utfs.io", "ufs.uploadthing.com"];

export function getUploadThingKey(url: string): string | null {
	if (!URL.canParse(url)) return null;
	const { hostname, pathname } = new URL(url);

	const isUploadThing = UPLOADTHING_HOSTS.some(
		(host) => hostname === host || hostname.endsWith(`.${host}`)
	);
	if (!isUploadThing) return null;

	return pathname.split("/").filter(Boolean).at(-1) ?? null;
}

const utapi = new UTApi();

// Runs after the database write, and never fails the request: a leftover file only wastes
// storage, while a missing file would break the skin.
export async function deleteUploadThingImages(urls: string[]) {
	const keys = urls.map(getUploadThingKey).filter((key) => key !== null);
	if (keys.length === 0) return;

	try {
		const { deletedCount } = await utapi.deleteFiles(keys);
		if (deletedCount < keys.length) {
			console.warn(`[uploadthing] deleted ${deletedCount}/${keys.length} files`, keys);
		}
	} catch (e) {
		console.error("[uploadthing] failed to delete files", keys, e);
	}
}
