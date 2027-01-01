import { english, type Translate } from "$lib/i18n/english";
import type { Id } from "$convex/_generated/dataModel";
import type { SkinWithPlayers } from "$lib/types";
import type { ImageItem } from "../../skin-images";
import { MAX_SOURCES, sourcesOf } from "$convex/lib/sources";

export type SkinDraft = {
	/** `sources` are the download links in order, main one first; blank rows are dropped on save. */
	skin: { name: string; author: string; sources: string[]; extras: string; tags: string[] };
	images: ImageItem[];
	player_ids: Id<"players">[];
	/** A dropped .osk, uploaded to Google Drive on save; its link becomes the first source. */
	osk: File | null;
};

export function snapshotFromSkin(s: SkinWithPlayers): SkinDraft {
	return {
		skin: {
			name: s.name,
			author: s.author ?? "",
			sources: sourcesOf(s).map((source) => source.url),
			extras: s.extras?.url ?? "",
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

const filledLinks = (draft: SkinDraft) =>
	draft.skin.sources.map((url) => url.trim()).filter((url) => url !== "");

const sortedPlayers = (draft: SkinDraft) => [...draft.player_ids].sort();

const playersChanged = (draft: SkinDraft, base: SkinDraft) =>
	json(sortedPlayers(draft)) !== json(sortedPlayers(base));

/**
 * Whether the draft differs from the loaded skin. Files can't be JSON-compared, so images are
 * compared by id (url or blob preview), in order; players by who is assigned, in any order.
 */
export function draftChanged(draft: SkinDraft, base: SkinDraft): boolean {
	const ids = (d: SkinDraft) => d.images.map((i) => i.id);
	return (
		json(draft.skin) !== json(base.skin) ||
		json(ids(draft)) !== json(ids(base)) ||
		playersChanged(draft, base) ||
		draft.osk !== base.osk
	);
}

export function draftError(draft: SkinDraft, t: Translate = english): string | null {
	if (draft.skin.name.trim() === "") return t("dashboard.skins.needs_name");
	const links = filledLinks(draft);
	// A pending .osk brings its own link.
	if (links.some((url) => !URL.canParse(url)) || (!draft.osk && links.length === 0)) {
		return t("dashboard.skins.needs_link");
	}
	// Checked before the upload, which would otherwise finish and then be refused as one link too many.
	if (links.length + (draft.osk ? 1 : 0) > MAX_SOURCES) return t("errors.skin.bad_sources");
	const extras = draft.skin.extras.trim();
	if (extras && !URL.canParse(extras)) return t("dashboard.skins.needs_extras_link");
	return null;
}

// The server deletes uploaded images that are no longer in the list.
export function skinBody(draft: SkinDraft, base: SkinDraft, preview_images: string[]) {
	const hashes = new Map(
		draft.images.flatMap((item) =>
			item.kind === "url" && item.hash ? [[item.url, item.hash]] : []
		)
	);
	return {
		name: draft.skin.name.trim(),
		author: draft.skin.author.trim(),
		sources: filledLinks(draft).map((url) => ({ url })),
		extras: draft.skin.extras.trim() ? { url: draft.skin.extras.trim() } : undefined,
		tags: draft.skin.tags,
		preview_images,
		preview_hashes: preview_images.map((url) => hashes.get(url) ?? ""),
		// Left out when untouched, so a player who added the skin meanwhile stays linked.
		...(playersChanged(draft, base) && { player_ids: draft.player_ids })
	};
}
