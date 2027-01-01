import type { Doc } from "$convex/_generated/dataModel";
import type { EditedPlayer } from "$lib/types";
import { skinsChanged, type DraftSkin } from "../../player-skins";

export type PlayerSnapshot = ReturnType<typeof snapshotFromPlayer>;

/** Each list item carries its skin doc, so the list renders without looking skins up by id. */
export type SkinItem = DraftSkin & {
	skin: Pick<Doc<"skins">, "_id" | "name" | "author" | "preview_images">;
};

export type PlayerDraft = { player: PlayerSnapshot; skins: SkinItem[] };

export function snapshotFromPlayer(p: Doc<"players">) {
	return {
		name: p.name,
		cover_url: p.cover_url,
		hue: p.hue,
		description: p.description,
		bio: p.bio ?? "",
		previous_usernames: p.previous_usernames ?? [],
		links: p.links ?? [],
		tags: p.tags ?? [],
		badges: p.badges ?? []
	} satisfies Partial<Doc<"players">>;
}

/** The skins as the draft lists them; they come in the page's order already. */
export function playerSkinItems(entries: EditedPlayer["skins"]): SkinItem[] {
	return entries.map(({ skin, hidden }) => ({ id: skin._id, hidden, skin }));
}

const fieldKeys = (draft: PlayerDraft) => Object.keys(draft.player) as (keyof PlayerSnapshot)[];

// Field values are plain JSON (strings, numbers, arrays of objects), so comparing their JSON is enough.
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function draftChanged(draft: PlayerDraft, base: PlayerDraft): boolean {
	return (
		fieldKeys(draft).some((key) => !same(draft.player[key], base.player[key])) ||
		skinsChanged(draft.skins, base.skins)
	);
}

/**
 * The PATCH body: only what changed, so a save never writes back what was loaded. The skin list goes
 * whole, and only when it changed (assignments, order and visibility, in the fields' transaction).
 */
export function playerPatch(draft: PlayerDraft, base: PlayerDraft) {
	const changed = fieldKeys(draft).filter((key) => !same(draft.player[key], base.player[key]));
	return {
		...(Object.fromEntries(
			changed.map((key) => [key, draft.player[key]])
		) as Partial<PlayerSnapshot>),
		...(skinsChanged(draft.skins, base.skins) && {
			skins: draft.skins.map(({ id, hidden }) => ({ id, hidden }))
		})
	};
}
