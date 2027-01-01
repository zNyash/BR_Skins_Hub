import { error } from "@sveltejs/kit";
import { tRequest } from "$lib/i18n/server";
import { env } from "$env/dynamic/private";
import { letterFolder } from "$lib/osk/osk";

export type DriveConfig = {
	clientId: string;
	clientSecret: string;
	refreshToken: string;
	folderId: string;
};

const FILES = "https://www.googleapis.com/drive/v3/files";
const FOLDER = "application/vnd.google-apps.folder";

export function getDriveFileId(url: string): string | null {
	if (!URL.canParse(url)) return null;
	const { hostname, pathname, searchParams } = new URL(url);
	if (hostname !== "drive.google.com") return null;
	return searchParams.get("id") ?? /^\/file\/d\/([^/]+)/.exec(pathname)?.[1] ?? null;
}

// `uc?export=download` shows a "can't scan for viruses" page for some files (not only big ones);
// `confirm=t` on the usercontent host skips it. Undocumented, so if downloads start landing on a
// Google page again, this is the place to look.
export function directDownloadUrl(url: string): string | null {
	const id = getDriveFileId(url);
	// Older shared files need their resourcekey, which the usercontent link can't carry.
	if (!id || new URL(url).searchParams.has("resourcekey")) return null;
	return `https://drive.usercontent.google.com/download?id=${encodeURIComponent(id)}&export=download&confirm=t`;
}

// Drive query strings are single-quoted: backslashes and quotes inside need escaping.
const quote = (value: string) => `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;

export function createDrive(config: DriveConfig, fetchFn: typeof fetch = fetch) {
	let token: { value: string; expiresAt: number } | null = null;

	async function accessToken(signal?: AbortSignal) {
		if (token && Date.now() < token.expiresAt) return token.value;
		const response = await fetchFn("https://oauth2.googleapis.com/token", {
			method: "POST",
			signal,
			body: new URLSearchParams({
				client_id: config.clientId,
				client_secret: config.clientSecret,
				refresh_token: config.refreshToken,
				grant_type: "refresh_token"
			})
		});
		const body = await ok(response).json();
		// Refresh a minute early, so a token never expires mid-request.
		token = { value: body.access_token, expiresAt: Date.now() + (body.expires_in - 60) * 1000 };
		return token.value;
	}

	function ok(response: Response) {
		if (!response.ok) throw new Error(`Google Drive: ${response.status} ${response.statusText}`);
		return response;
	}

	async function call(url: string, init: RequestInit & { json?: unknown } = {}) {
		const { json, ...rest } = init;
		const headers = new Headers(rest.headers);
		headers.set("Authorization", `Bearer ${await accessToken(rest.signal ?? undefined)}`);
		if (json !== undefined) headers.set("Content-Type", "application/json; charset=UTF-8");
		return ok(
			await fetchFn(url, {
				...rest,
				headers,
				...(json !== undefined && { body: JSON.stringify(json) })
			})
		);
	}

	/** The id of the letter folder inside `skins`, created when missing. The oldest wins if there are several. */
	async function folderFor(skinName: string) {
		const name = letterFolder(skinName);
		const q = `${quote(config.folderId)} in parents and name = ${quote(name)} and mimeType = '${FOLDER}' and trashed = false`;
		const search = new URLSearchParams({
			q,
			orderBy: "createdTime",
			fields: "files(id)",
			pageSize: "1"
		});
		const { files } = await (await call(`${FILES}?${search}`)).json();
		if (files[0]) return files[0].id as string;

		const created = await call(`${FILES}?fields=id`, {
			method: "POST",
			json: { name, mimeType: FOLDER, parents: [config.folderId] }
		});
		return (await created.json()).id as string;
	}

	async function meta(id: string): Promise<{ mimeType: string; parents: string[] }> {
		const response = await call(`${FILES}/${encodeURIComponent(id)}?fields=mimeType,parents`);
		const body = await response.json();
		return { mimeType: body.mimeType, parents: body.parents ?? [] };
	}

	/** Whether a file with these parents sits directly in `skins` or in one of its letter folders. */
	async function inSkins(parents: string[]) {
		if (parents.includes(config.folderId)) return true;
		for (const parent of parents) {
			if ((await meta(parent)).parents.includes(config.folderId)) return true;
		}
		return false;
	}

	return {
		// `origin` is what lets the browser PUT the file to the session url cross-origin.
		async startUpload(o: { fileName: string; size: number; skinName: string; origin: string }) {
			const parent = await folderFor(o.skinName);
			const response = await call(
				"https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable",
				{
					method: "POST",
					headers: {
						"X-Upload-Content-Length": String(o.size),
						"X-Upload-Content-Type": "application/octet-stream",
						Origin: o.origin
					},
					json: { name: o.fileName, parents: [parent] }
				}
			);
			const location = response.headers.get("Location");
			if (!location) throw new Error("Google Drive: no upload url in the response");
			return location;
		},

		/** The file's size in bytes, or null when Drive doesn't give one. */
		async size(url: string, signal?: AbortSignal): Promise<number | null> {
			const id = getDriveFileId(url);
			if (!id) return null;
			const response = await call(`${FILES}/${encodeURIComponent(id)}?fields=size`, { signal });
			const size = Number((await response.json()).size);
			return Number.isFinite(size) && size > 0 ? size : null;
		},

		/** Makes a file public. Like `trash`, only for files (not folders) inside `skins`; 403 otherwise. */
		async publish(fileId: string) {
			const file = await meta(fileId);
			if (file.mimeType === FOLDER || !(await inSkins(file.parents))) {
				error(403, tRequest()("errors.drive.outside_skins"));
			}
			await call(`${FILES}/${encodeURIComponent(fileId)}/permissions`, {
				method: "POST",
				json: { role: "reader", type: "anyone" }
			});
			return `https://drive.google.com/uc?export=download&id=${fileId}`;
		},

		/**
		 * Moves the file a Drive link points to into the trash. With full Drive access this could
		 * reach anything, so it only trashes files (never folders) inside `skins` or one of its
		 * letter folders, and skips a file that a `keep` link (in any link form) still points to.
		 */
		async trash(url: string, keep: string[] = []) {
			const id = getDriveFileId(url);
			if (!id || keep.some((link) => getDriveFileId(link) === id)) return;

			const file = await meta(id);
			if (file.mimeType === FOLDER) return;
			if (!(await inSkins(file.parents))) return;

			await call(`${FILES}/${encodeURIComponent(id)}`, {
				method: "PATCH",
				json: { trashed: true }
			});
		}
	};
}

let drive: ReturnType<typeof createDrive> | null = null;

export function getDrive() {
	if (drive) return drive;
	const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, GOOGLE_DRIVE_FOLDER_ID } =
		env;
	if (
		!GOOGLE_CLIENT_ID ||
		!GOOGLE_CLIENT_SECRET ||
		!GOOGLE_REFRESH_TOKEN ||
		!GOOGLE_DRIVE_FOLDER_ID
	) {
		error(500, tRequest()("errors.drive.not_configured"));
	}
	drive = createDrive({
		clientId: GOOGLE_CLIENT_ID,
		clientSecret: GOOGLE_CLIENT_SECRET,
		refreshToken: GOOGLE_REFRESH_TOKEN,
		folderId: GOOGLE_DRIVE_FOLDER_ID
	});
	return drive;
}

// A page waits for the size, so the lookup is short and a link that gave none is left alone a while.
const SIZE_LOOKUP_MS = 2000;
const SIZE_RETRY_MS = 60 * 60 * 1000;
const MAX_REMEMBERED_LINKS = 500;
/** Links that gave no size, and when each may be asked again. */
const noSizeUntil = new Map<string, number>();

function rememberNoSize(url: string) {
	noSizeUntil.delete(url);
	noSizeUntil.set(url, Date.now() + SIZE_RETRY_MS);
	// A Map keeps insertion order, so the first key is the oldest.
	if (noSizeUntil.size > MAX_REMEMBERED_LINKS) noSizeUntil.delete(noSizeUntil.keys().next().value!);
}

// A missing size must never fail a page, so errors are only logged.
export async function driveFileSize(url: string): Promise<number | null> {
	if (!getDriveFileId(url)) return null;
	if (Date.now() < (noSizeUntil.get(url) ?? 0)) return null;
	try {
		const size = await getDrive().size(url, AbortSignal.timeout(SIZE_LOOKUP_MS));
		if (size === null) rememberNoSize(url);
		return size;
	} catch (e) {
		console.error("[drive] failed to read the size of", url, e);
		rememberNoSize(url);
		return null;
	}
}

// Cleanup must never fail a save, so errors are only logged.
export async function trashDriveFile(url: string, keep: string[] = []) {
	if (!getDriveFileId(url)) return;
	try {
		await getDrive().trash(url, keep);
	} catch (e) {
		console.error("[drive] failed to trash", url, e);
	}
}
