import { createUploadthing, UploadThingError, UTApi, type FileRouter } from "uploadthing/server";
import { api } from "$convex/_generated/api";
import { MAX_COLORS } from "$convex/lib/devices";
import { can, type Permission } from "$convex/lib/roles";
import { sessionTokenFrom, viewerArgs } from "./auth";
import { mutateAsServer, queryAsServer } from "./convex";

export type OurFileRouter = typeof ourFileRouter;

// --- Upload route ---
const f = createUploadthing();

/** The signed-in person behind an upload, or null. */
async function viewerOf(req: Request) {
	const args = await viewerArgs(sessionTokenFrom(req), new URL(req.url));
	return args && (await queryAsServer(api.roles.viewer, args));
}

function allow(permission: Permission) {
	return async ({ req }: { req: Request }) => {
		const viewer = await viewerOf(req);
		if (!can(viewer?.role, permission)) throw new UploadThingError("You don't have access");
		return {};
	};
}

// A player with a profile uploads the screenshots of a skin request.
export async function allowProfile({ req, files }: { req: Request; files: readonly unknown[] }) {
	const viewer = await viewerOf(req);
	const account = viewer && (await queryAsServer(api.auth.getUser, { osu_id: viewer.osu_id }));
	if (!viewer || !account?.player_id) throw new UploadThingError("You don't have access");
	await mutateAsServer(api.skinRequests.reserveUploads, {
		osu_id: viewer.osu_id,
		count: files.length
	});
	return { osu_id: viewer.osu_id };
}

export const ourFileRouter = {
	imageUploader: f({ image: { maxFileSize: "8MB", maxFileCount: 10 } })
		.middleware(allow("content.edit"))
		.onUploadComplete(({ file }) => ({ url: file.ufsUrl })),
	// A device's photo: Moderators create devices from the request queue, so they upload it too.
	// A save uploads every new color photo at once.
	deviceImageUploader: f({ image: { maxFileSize: "8MB", maxFileCount: MAX_COLORS } })
		.middleware(allow("requests.handle"))
		.onUploadComplete(({ file }) => ({ url: file.ufsUrl })),
	requestImageUploader: f({ image: { maxFileSize: "8MB", maxFileCount: 6 } })
		.middleware(allowProfile)
		.onUploadComplete(async ({ metadata, file }) => {
			// Recorded so a request can only use (and a failed send only delete) the sender's own files.
			await mutateAsServer(api.skinRequests.recordUpload, {
				osu_id: metadata.osu_id,
				url: file.ufsUrl
			});
			return { url: file.ufsUrl };
		})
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
