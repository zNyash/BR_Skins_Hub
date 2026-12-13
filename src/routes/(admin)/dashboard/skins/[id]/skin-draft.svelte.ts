import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import { uploadOsk, type OskStatus } from "$lib/osk/drive-upload";
import type { SkinWithPlayers } from "$lib/types";
import { createDraft, type Report } from "$lib/unsaved/draft.svelte";
import { resolveImageUrls, revokePreviews } from "../../skin-images";
import { createUploadThing } from "../../uploadthing";
import {
	draftChanged,
	draftError,
	skinBody,
	snapshotFromSkin,
	type SkinDraft
} from "./skin-fields";

export function createSkinDraft(skin: () => SkinWithPlayers) {
	// Not part of the draft: neither makes the skin "changed".
	let optimizeOsk = $state(true);
	let oskStatus = $state<OskStatus | null>(null);

	// Set by the save in progress; UploadThing takes its progress callback once, up front.
	let onProgress: ((percent: number) => void) | null = null;
	const { startUpload } = createUploadThing("imageUploader", {
		onUploadError: (error) => console.error("[uploadthing]", error),
		onUploadProgress: (percent) => onProgress?.(percent)
	});

	async function uploadPendingOsk(draft: SkinDraft, report: Report) {
		if (!draft.osk) return;
		try {
			draft.skin.download_url = await uploadOsk(draft.osk, draft.skin.name.trim(), {
				optimize: optimizeOsk,
				onStatus: (status) => {
					oskStatus = status;
					report(status);
				}
			});
			// Uploaded: saving again (e.g. after a failed PATCH) doesn't upload it twice.
			draft.osk = null;
		} finally {
			oskStatus = null;
		}
	}

	async function uploadPendingImages(draft: SkinDraft, report: Report): Promise<string[]> {
		const files = draft.images.flatMap((item) => (item.kind === "file" ? [item.file] : []));
		if (files.length === 0) return resolveImageUrls(draft.images, []);
		report({ label: "dashboard.upload.images", percent: 0 });
		onProgress = (percent) => report({ label: "dashboard.upload.images", percent });
		let uploaded;
		try {
			uploaded = await startUpload(files);
		} finally {
			onProgress = null;
		}
		if (!uploaded) throw new Error(t("dashboard.upload.images_failed"));
		const urls = resolveImageUrls(
			draft.images,
			uploaded.map((file) => file.ufsUrl)
		);
		// From here on they're ordinary uploaded images, so saving again doesn't upload them twice.
		revokePreviews(draft.images);
		draft.images = urls.map((url) => ({ id: url, kind: "url", url }));
		return urls;
	}

	const editor = createDraft<SkinDraft>({
		loaded: () => snapshotFromSkin(skin()),
		isChanged: draftChanged,
		problem: (draft) => draftError(draft, t),
		send: async (draft, _base, report) => {
			await uploadPendingOsk(draft, report);
			const preview_images = await uploadPendingImages(draft, report);
			report({ label: "profile.unsaved.saving", percent: null });
			await request(`/api/skins/${skin()._id}`, {
				method: "PATCH",
				body: skinBody($state.snapshot(draft) as SkinDraft, preview_images)
			});
		},
		reload: () => Promise.all([invalidate("app:skins"), invalidate("app:players")]),
		get savedMessage() {
			return t("dashboard.skins.saved");
		},
		release: (draft) => revokePreviews(draft.images)
	});

	return {
		get draft() {
			return editor.draft;
		},
		set draft(value) {
			editor.draft = value;
		},
		get optimizeOsk() {
			return optimizeOsk;
		},
		set optimizeOsk(value) {
			optimizeOsk = value;
		},
		get oskStatus() {
			return oskStatus;
		},
		isDirty: editor.isDirty,
		status: editor.status,
		reset: editor.reset,
		save: editor.save
	};
}
