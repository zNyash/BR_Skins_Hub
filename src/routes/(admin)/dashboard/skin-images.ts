// `id` (the url, or the blob preview for a pending file) is what the sortable list keys on.
export type ImageItem =
	| { id: string; kind: "url"; url: string }
	| { id: string; kind: "file"; file: File; preview: string };

export function resolveImageUrls(items: readonly ImageItem[], uploadedUrls: readonly string[]) {
	const fileCount = items.filter((item) => item.kind === "file").length;
	if (fileCount !== uploadedUrls.length) {
		throw new Error(`Expected ${fileCount} uploaded images, got ${uploadedUrls.length}`);
	}

	let next = 0;
	return items.map((item) => (item.kind === "url" ? item.url : uploadedUrls[next++]));
}

/** A blob url holds its file in memory until revoked, so free them whenever pending images go away. */
export function revokePreviews(items: readonly (ImageItem | null)[]) {
	for (const item of items) if (item?.kind === "file") URL.revokeObjectURL(item.preview);
}

/** Sends files somewhere and returns their urls in order, or undefined when the upload fails. */
export type Uploader = (
	files: File[],
	onProgress: (percent: number) => void
) => Promise<string[] | undefined>;

/**
 * Uploads the pending files and turns them into ordinary url items in place (freeing their
 * previews), so saving again doesn't upload them twice. Returns every url, in order.
 */
export async function uploadPending(
	items: ImageItem[],
	upload: Uploader,
	{ onProgress, failed }: { onProgress: (percent: number) => void; failed: string }
): Promise<string[]> {
	const files = items.flatMap((item) => (item.kind === "file" ? [item.file] : []));
	if (files.length === 0) return resolveImageUrls(items, []);
	onProgress(0);
	const uploaded = await upload(files, onProgress);
	if (!uploaded) throw new Error(failed);
	const urls = resolveImageUrls(items, uploaded);
	revokePreviews(items);
	items.splice(0, items.length, ...urls.map((url): ImageItem => ({ id: url, kind: "url", url })));
	return urls;
}
