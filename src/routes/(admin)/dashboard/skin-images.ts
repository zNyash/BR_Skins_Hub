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
