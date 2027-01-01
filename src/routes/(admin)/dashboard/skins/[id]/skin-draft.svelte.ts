import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import { uploadOsk, type OskStatus } from "$lib/osk/drive-upload";
import { hashImage } from "$lib/thumbhash";
import type { SkinWithPlayers } from "$lib/types";
import { createDraft, type Report } from "$lib/unsaved/draft.svelte";
import { revokePreviews, uploadPending } from "../../skin-images";
import { createImageUploader } from "$lib/uploadthing";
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

	const upload = createImageUploader();

	async function uploadPendingOsk(draft: SkinDraft, report: Report) {
		if (!draft.osk) return;
		try {
			const link = await uploadOsk(draft.osk, draft.skin.name.trim(), {
				optimize: optimizeOsk,
				onStatus: (status) => {
					oskStatus = status;
					report(status);
				}
			});
			draft.skin.sources = [link, ...draft.skin.sources];
			// Uploaded: saving again (e.g. after a failed PATCH) doesn't upload it twice.
			draft.osk = null;
		} finally {
			oskStatus = null;
		}
	}

	const editor = createDraft<SkinDraft>({
		loaded: () => snapshotFromSkin(skin()),
		isChanged: draftChanged,
		problem: (draft) => draftError(draft, t),
		send: async (draft, base, report) => {
			await uploadPendingOsk(draft, report);
			const preview_images = await uploadPending(draft.images, upload, {
				onProgress: (percent) => report({ label: "dashboard.upload.images", percent }),
				failed: t("dashboard.upload.images_failed"),
				hash: hashImage
			});
			report({ label: "profile.unsaved.saving", percent: null });
			await request(`/api/skins/${skin()._id}`, {
				method: "PATCH",
				body: skinBody($state.snapshot(draft) as SkinDraft, base, preview_images)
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
