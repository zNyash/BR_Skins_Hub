import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import type { Device } from "$lib/types";
import { createDraft, type Report } from "$lib/unsaved/draft.svelte";
import { reloadDevices } from "../../kept-lists.svelte";
import { revokePreviews, uploadPending } from "../../skin-images";
import { createImageUploader } from "$lib/uploadthing";
import {
	deviceBody,
	draftChanged,
	draftError,
	sentColors,
	snapshotFromDevice,
	type DeviceDraft
} from "./device-fields";

export function createDeviceDraft(device: () => Device, isImageBusy: () => boolean) {
	const upload = createImageUploader("deviceImageUploader");

	/** Uploads every pending photo in one go; returns each sent color's url (or undefined). */
	async function uploadImages(draft: DeviceDraft, report: Report) {
		const sent = sentColors(draft);
		const images = sent.flatMap((c) => (c.image ? [c.image] : []));
		const urls = await uploadPending(images, upload, {
			onProgress: (percent) => report({ label: "dashboard.upload.image", percent }),
			failed: t("dashboard.upload.images_failed")
		});
		// uploadPending turned the files into url items: put them back on their colors.
		let next = 0;
		return sent.map((c) => {
			if (!c.image) return undefined;
			c.image = images[next];
			return urls[next++];
		});
	}

	return createDraft<DeviceDraft>({
		loaded: () => snapshotFromDevice(device()),
		isChanged: draftChanged,
		problem: (draft) => draftError(draft, isImageBusy(), t),
		send: async (draft, _base, report) => {
			const urls = await uploadImages(draft, report);
			report({ label: "profile.unsaved.saving", percent: null });
			await request(`/api/devices/${device()._id}`, {
				method: "PATCH",
				body: deviceBody($state.snapshot(draft) as DeviceDraft, urls)
			});
		},
		reload: async () => {
			// The next save sends the whole device, so the old values can't come back into the form.
			if (!(await reloadDevices())) throw new Error(t("dashboard.devices.saved_not_reloaded"));
		},
		get savedMessage() {
			return t("dashboard.devices.saved");
		},
		release: (draft) => revokePreviews(draft.colors.map((c) => c.image))
	});
}
