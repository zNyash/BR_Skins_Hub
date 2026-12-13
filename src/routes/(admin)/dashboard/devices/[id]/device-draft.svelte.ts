import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import type { Device } from "$lib/types";
import { createDraft, type Report } from "$lib/unsaved/draft.svelte";
import { revokePreviews } from "../../skin-images";
import { createUploadThing } from "../../uploadthing";
import {
	deviceBody,
	draftChanged,
	draftError,
	snapshotFromDevice,
	type DeviceDraft
} from "./device-fields";

export function createDeviceDraft(device: () => Device, isImageBusy: () => boolean) {
	// Set by the save in progress; UploadThing takes its progress callback once, up front.
	let onProgress: ((percent: number) => void) | null = null;
	const { startUpload } = createUploadThing("imageUploader", {
		onUploadError: (error) => console.error("[uploadthing]", error),
		onUploadProgress: (percent) => onProgress?.(percent)
	});

	async function uploadPendingImage(
		draft: DeviceDraft,
		report: Report
	): Promise<string | undefined> {
		const image = draft.image;
		if (!image) return undefined;
		if (image.kind === "url") return image.url;
		report({ label: "dashboard.upload.image", percent: 0 });
		onProgress = (percent) => report({ label: "dashboard.upload.image", percent });
		let uploaded;
		try {
			uploaded = await startUpload([image.file]);
		} finally {
			onProgress = null;
		}
		const url = uploaded?.[0]?.ufsUrl;
		if (!url) throw new Error(t("dashboard.upload.images_failed"));
		// From here on it's an ordinary uploaded image, so saving again doesn't upload it twice.
		revokePreviews([image]);
		draft.image = { id: url, kind: "url", url };
		return url;
	}

	return createDraft<DeviceDraft>({
		loaded: () => snapshotFromDevice(device()),
		isChanged: draftChanged,
		problem: (draft) => draftError(draft, isImageBusy(), t),
		send: async (draft, _base, report) => {
			const image_url = await uploadPendingImage(draft, report);
			report({ label: "profile.unsaved.saving", percent: null });
			await request(`/api/devices/${device()._id}`, {
				method: "PATCH",
				body: deviceBody($state.snapshot(draft) as DeviceDraft, image_url)
			});
		},
		reload: () => invalidate("app:devices"),
		get savedMessage() {
			return t("dashboard.devices.saved");
		},
		release: (draft) => revokePreviews([draft.image])
	});
}
