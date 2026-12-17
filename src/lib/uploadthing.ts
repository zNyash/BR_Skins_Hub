import { generateSvelteHelpers } from "@uploadthing/svelte";
import type { OurFileRouter } from "$lib/server/uploadthing";

/** Sends files somewhere and returns their urls in order, or undefined when the upload fails. */
export type Uploader = (
	files: File[],
	onProgress: (percent: number) => void
) => Promise<string[] | undefined>;

const { createUploadThing } = generateSvelteHelpers<OurFileRouter>();

/** An UploadThing image uploader. Call it while a component is being set up. */
export function createImageUploader(
	endpoint: "imageUploader" | "deviceImageUploader" | "requestImageUploader" = "imageUploader"
): Uploader {
	// UploadThing takes its progress callback once, up front, so it forwards to the current upload.
	let onProgress: ((percent: number) => void) | null = null;
	const { startUpload } = createUploadThing(endpoint, {
		onUploadError: (error) => console.error("[uploadthing]", error),
		onUploadProgress: (percent) => onProgress?.(percent)
	});
	return async (files, progress) => {
		onProgress = progress;
		try {
			return (await startUpload(files))?.map((file) => file.ufsUrl);
		} finally {
			onProgress = null;
		}
	};
}
