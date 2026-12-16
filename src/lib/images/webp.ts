/**
 * The image as a WebP file, scaled down (never up) so its longest side is at most `maxSide`.
 * Browser only. Throws when the browser can't decode the file as an image.
 */
export async function toWebp(
	file: File,
	{ maxSide = 1920, quality = 0.8 }: { maxSide?: number; quality?: number } = {}
): Promise<File> {
	const bitmap = await createImageBitmap(file);
	try {
		const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
		const width = Math.max(1, Math.round(bitmap.width * scale));
		const height = Math.max(1, Math.round(bitmap.height * scale));
		const canvas = new OffscreenCanvas(width, height);
		canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
		const blob = await canvas.convertToBlob({ type: "image/webp", quality });
		const name = file.name.replace(/\.[^.]*$/, "") + ".webp";
		return new File([blob], name, { type: "image/webp" });
	} finally {
		bitmap.close();
	}
}
