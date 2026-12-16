import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import type { Device } from "$lib/types";
import { createDraft, type Report } from "$lib/unsaved/draft.svelte";
import { revokePreviews, uploadPending } from "../../skin-images";
import { createImageUploader } from "../../uploadthing";
import {
	deviceBody,
	draftChanged,
	draftError,
	snapshotFromDevice,
	type DeviceDraft
} from "./device-fields";

export function createDeviceDraft(device: () => Device, isImageBusy: () => boolean) {
	const upload = createImageUploader("deviceImageUploader");

	async function uploadPendingImage(draft: DeviceDraft, report: Report) {
		if (!draft.image) return undefined;
		const images = [draft.image];
		const [url] = await uploadPending(images, upload, {
			onProgress: (percent) => report({ label: "dashboard.upload.image", percent }),
			failed: t("dashboard.upload.images_failed")
		});
		draft.image = images[0];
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
