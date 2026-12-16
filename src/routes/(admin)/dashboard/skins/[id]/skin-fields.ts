import { english, type Translate } from "$lib/i18n/english";
import type { Id } from "$convex/_generated/dataModel";
import type { SkinWithPlayers } from "$lib/types";
import type { ImageItem } from "../../skin-images";

export type SkinDraft = {
	skin: { name: string; author: string; download_url: string; tags: string[] };
	images: ImageItem[];
	player_ids: Id<"players">[];
	/** A dropped .osk, uploaded to Google Drive on save; its link replaces `download_url`. */
	osk: File | null;
};

export function snapshotFromSkin(s: SkinWithPlayers): SkinDraft {
	return {
		skin: {
			name: s.name,
			author: s.author ?? "",
			download_url: s.download_url,
			tags: s.tags ?? []
		},
		images: s.preview_images.map((url, i) => {
			const hash = s.preview_hashes?.[i];
			return { id: url, kind: "url", url, ...(hash ? { hash } : {}) };
		}),
		player_ids: s.players.map((p) => p._id),
		osk: null
	};
}

const json = (v: unknown) => JSON.stringify(v);

/**
 * Whether the draft differs from the loaded skin. Files can't be JSON-compared, so images are
 * compared by id (url or blob preview), in order; players by who is assigned, in any order.
 */
export function draftChanged(draft: SkinDraft, base: SkinDraft): boolean {
	const ids = (d: SkinDraft) => d.images.map((i) => i.id);
	const players = (d: SkinDraft) => [...d.player_ids].sort();
	return (
		json(draft.skin) !== json(base.skin) ||
		json(ids(draft)) !== json(ids(base)) ||
		json(players(draft)) !== json(players(base)) ||
		draft.osk !== base.osk
	);
}

export function draftError(draft: SkinDraft, t: Translate = english): string | null {
	if (draft.skin.name.trim() === "") return t("dashboard.skins.needs_name");
	// A pending .osk brings its own link.
	if (!draft.osk && !URL.canParse(draft.skin.download_url.trim())) {
		return t("dashboard.skins.needs_link");
	}
	return null;
}

// The server deletes uploaded images that are no longer in the list.
export function skinBody(draft: SkinDraft, preview_images: string[]) {
	const hashes = new Map(
		draft.images.flatMap((item) =>
			item.kind === "url" && item.hash ? [[item.url, item.hash]] : []
		)
	);
	return {
		name: draft.skin.name.trim(),
		author: draft.skin.author.trim(),
		download_url: draft.skin.download_url.trim(),
		tags: draft.skin.tags,
		preview_images,
		preview_hashes: preview_images.map((url) => hashes.get(url) ?? ""),
		player_ids: draft.player_ids
	};
}
