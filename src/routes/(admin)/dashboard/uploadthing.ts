import { generateSvelteHelpers } from "@uploadthing/svelte";
import type { OurFileRouter } from "$lib/server/uploadthing";
import type { Uploader } from "./skin-images";

const { createUploadThing } = generateSvelteHelpers<OurFileRouter>();

/** The UploadThing image uploader. Call it while a component is being set up. */
export function createImageUploader(): Uploader {
	// UploadThing takes its progress callback once, up front, so it forwards to the current upload.
	let onProgress: ((percent: number) => void) | null = null;
	const { startUpload } = createUploadThing("imageUploader", {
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
