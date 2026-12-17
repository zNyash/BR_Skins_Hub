import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import type { Device } from "$lib/types";
import { createDraft, type Report } from "$lib/unsaved/draft.svelte";
import { revokePreviews, uploadPending } from "../../skin-images";
import { createImageUploader } from "$lib/uploadthing";
import {
	deviceBody,
	draftChanged,
	draftError,
	hasColors,
	snapshotFromDevice,
	type DeviceDraft
} from "./device-fields";

export function createDeviceDraft(device: () => Device, isImageBusy: () => boolean) {
	const upload = createImageUploader("deviceImageUploader");

	/** Uploads the main photo and the colors' in one go; returns each one's url (or undefined). */
	async function uploadImages(draft: DeviceDraft, report: Report) {
		const colors = hasColors(draft) ? draft.colors : [];
		const slots = [draft.image, ...colors.map((c) => c.image)];
		const images = slots.filter((item) => item !== null);
		const urls = await uploadPending(images, upload, {
			onProgress: (percent) => report({ label: "dashboard.upload.image", percent }),
			failed: t("dashboard.upload.images_failed")
		});
		// uploadPending turned the files into url items: put them back in their slots.
		let next = 0;
		const placed = slots.map((item) => (item ? { item: images[next], url: urls[next++] } : null));
		if (placed[0]) draft.image = placed[0].item;
		colors.forEach((c, i) => {
			if (placed[i + 1]) c.image = placed[i + 1]!.item;
		});
		return { image_url: placed[0]?.url, colorUrls: placed.slice(1).map((p) => p?.url) };
	}

	return createDraft<DeviceDraft>({
		loaded: () => snapshotFromDevice(device()),
		isChanged: draftChanged,
		problem: (draft) => draftError(draft, isImageBusy(), t),
		send: async (draft, _base, report) => {
			const { image_url, colorUrls } = await uploadImages(draft, report);
			report({ label: "profile.unsaved.saving", percent: null });
			await request(`/api/devices/${device()._id}`, {
				method: "PATCH",
				body: deviceBody($state.snapshot(draft) as DeviceDraft, image_url, colorUrls)
			});
		},
		reload: () => invalidate("app:devices"),
		get savedMessage() {
			return t("dashboard.devices.saved");
		},
		release: (draft) => revokePreviews([draft.image, ...draft.colors.map((c) => c.image)])
	});
}
