/** Images and the ThumbHash of each, by position. "" is an image with no hash yet. */
export type Previews = { preview_images: string[]; preview_hashes?: string[] };

/**
 * The hash of each of `images`, taken from the first source that has one for that image URL.
 * Hashes follow their image, so a reorder, a removal or a write that leaves the hashes out
 * keeps every image with its own. Undefined when no image has a hash, so the field stays off.
 */
export function alignHashes(images: string[], ...sources: Previews[]): string[] | undefined {
	const known = new Map<string, string>();
	for (const { preview_images, preview_hashes = [] } of sources) {
		preview_images.forEach((url, i) => {
			if (preview_hashes[i] && !known.has(url)) known.set(url, preview_hashes[i]);
		});
	}
	const hashes = images.map((url) => known.get(url) ?? "");
	return hashes.some(Boolean) ? hashes : undefined;
}
