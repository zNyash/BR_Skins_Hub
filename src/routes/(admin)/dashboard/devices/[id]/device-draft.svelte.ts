import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import type { Device } from "$lib/types";
import { createDraft } from "../../draft.svelte";
import { revokePreviews } from "../../skin-images";
import { createUploadThing } from "../../uploadthing";
import {
	deviceBody,
	draftChanged,
	draftError,
	snapshotFromDevice,
	type DeviceDraft
} from "./device-fields";

/** One editable copy of a device. Call it while a component initializes. */
export function createDeviceDraft(device: () => Device) {
	const { startUpload } = createUploadThing("imageUploader", {
		onUploadError: (error) => console.error("[uploadthing]", error)
	});

	/** Uploads a pending image and swaps it for its url. */
	async function uploadPendingImage(draft: DeviceDraft): Promise<string | undefined> {
		const image = draft.image;
		if (!image) return undefined;
		if (image.kind === "url") return image.url;
		const uploaded = await startUpload([image.file]);
		const url = uploaded?.[0]?.ufsUrl;
		if (!url) throw new Error("Image upload failed");
		// From here on it's an ordinary uploaded image, so saving again doesn't upload it twice.
		revokePreviews([image]);
		draft.image = { id: url, kind: "url", url };
		return url;
	}

	return createDraft<DeviceDraft>({
		loaded: () => snapshotFromDevice(device()),
		isChanged: draftChanged,
		problem: draftError,
		send: async (draft) => {
			const image_url = await uploadPendingImage(draft);
			await request(`/api/devices/${device()._id}`, {
				method: "PATCH",
				body: deviceBody($state.snapshot(draft) as DeviceDraft, image_url)
			});
		},
		reload: () => invalidate("app:devices"),
		savedMessage: "Device saved",
		release: (draft) => revokePreviews([draft.image])
	});
}
