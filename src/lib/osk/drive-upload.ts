import { request } from "$lib/api";
import type { OptimizeMessage } from "$lib/osk/osk-optimize.worker";
import type { TKey } from "$lib/i18n/dict";
import { t } from "$lib/i18n/t.svelte";

/** `label` is a dictionary key with its `params`; the status line translates it. */
export type OskStatus = {
	label: TKey;
	params?: Record<string, string | number>;
	percent: number | null;
};

// Optimizing is a bonus: if it fails, the original file is used.
export function optimizeOsk(file: File, onStatus: (status: OskStatus) => void): Promise<File> {
	return new Promise((resolve) => {
		const worker = new Worker(new URL("./osk-optimize.worker.ts", import.meta.url), {
			type: "module"
		});
		const finish = (result: File) => {
			worker.terminate();
			resolve(result);
		};
		worker.onmessage = ({ data }: MessageEvent<OptimizeMessage>) => {
			if (data.type === "status") onStatus(data.status);
			else if (data.type === "done") {
				const optimized = new File([data.bytes as Uint8Array<ArrayBuffer>], file.name, {
					type: file.type
				});
				console.info(
					`[osk] ${file.size} → ${optimized.size} bytes, ${data.sdAdded} SD images added`
				);
				finish(optimized);
			} else {
				console.warn("[osk] optimizing failed, uploading the original:", data.message);
				finish(file);
			}
		};
		worker.onerror = (e) => {
			console.warn("[osk] optimizer worker crashed, uploading the original:", e.message);
			finish(file);
		};
		worker.postMessage(file);
	});
}

function putFile(uploadUrl: string, file: File, onProgress: (percent: number) => void) {
	// fetch can't report upload progress, so this is the one place we use XMLHttpRequest.
	return new Promise<string>((resolve, reject) => {
		const fail = () => reject(new Error(t("dashboard.upload.drive_failed")));
		const xhr = new XMLHttpRequest();
		xhr.open("PUT", uploadUrl);
		xhr.upload.onprogress = (e) => {
			if (e.lengthComputable) onProgress(Math.round((e.loaded / e.total) * 100));
		};
		xhr.onload = () => {
			if (xhr.status !== 200 && xhr.status !== 201) return fail();
			try {
				resolve(JSON.parse(xhr.responseText).id);
			} catch {
				fail();
			}
		};
		xhr.onerror = fail;
		xhr.send(file);
	});
}

// The file goes from the browser straight to Google, not through our server.
export async function uploadOsk(
	file: File,
	skinName: string,
	{
		optimize,
		onStatus,
		requestId
	}: {
		optimize: boolean;
		onStatus: (status: OskStatus) => void;
		/** A moderator can upload only for a pending request, so it goes along with both calls. */
		requestId?: string;
	}
): Promise<string> {
	if (optimize) file = await optimizeOsk(file, onStatus);
	onStatus({ label: "dashboard.upload.starting", percent: null });
	const { upload_url } = await request<{ upload_url: string }>("/api/skins/osk/start", {
		method: "POST",
		body: { file_name: file.name, size: file.size, skin_name: skinName, request_id: requestId }
	});
	const file_id = await putFile(upload_url, file, (percent) =>
		onStatus({ label: "dashboard.upload.drive", percent })
	);
	onStatus({ label: "dashboard.upload.getting_link", percent: null });
	const { download_url } = await request<{ download_url: string }>("/api/skins/osk/finish", {
		method: "POST",
		body: { file_id, request_id: requestId }
	});
	return download_url;
}
