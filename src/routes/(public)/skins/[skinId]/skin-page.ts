import type { AuthorPart } from "$convex/lib/authors";

const SEPARATOR = /^(,|&|and)$/i;

/** The author names as chips: trimmed, with the ", " / " & " / " and " between them left out. */
export function authorChips(parts: AuthorPart[]): AuthorPart[] {
	return parts
		.map((part) => ({ ...part, text: part.text.trim() }))
		.filter((part) => part.text && !SEPARATOR.test(part.text));
}

export const FIRST_FACES = 12;

/** The "Used by" faces: the first 12 until expanded, and how many more there are. */
export function faces<T>(players: T[], expanded: boolean): { shown: T[]; more: number } {
	const shown = expanded ? players : players.slice(0, FIRST_FACES);
	return { shown, more: players.length - shown.length };
}

/** Which image the banner shows. The first one until images are labeled, then the song selection one. */
export function bannerImage(images: string[]): number | null {
	return images.length > 0 ? 0 : null;
}

export const MORE_FROM = 6;

type RankedSkin = {
	_id: string;
	name: string;
	download_count: number;
	players: { _id: string; hidden: boolean }[];
};

/**
 * "More from these players": the other skins this skin's players have on their page, the ones
 * most of them share first, then the most downloaded, then by name. A skin a player hid from their
 * page doesn't count for them, on either side.
 */
export function moreFromPlayers<S extends RankedSkin>(
	skinId: string,
	skins: S[],
	limit = MORE_FROM
): S[] {
	const visible = (skin: RankedSkin) => skin.players.filter((p) => !p.hidden).map((p) => p._id);
	const self = skins.find((s) => s._id === skinId);
	const users = new Set(self ? visible(self) : []);
	return skins
		.filter((s) => s._id !== skinId)
		.map((skin) => ({ skin, shared: visible(skin).filter((id) => users.has(id)).length }))
		.filter((s) => s.shared > 0)
		.sort(
			(a, b) =>
				b.shared - a.shared ||
				b.skin.download_count - a.skin.download_count ||
				a.skin.name.localeCompare(b.skin.name)
		)
		.slice(0, limit)
		.map((s) => s.skin);
}

/**
 * One gallery row at a width: as many columns as tiles, up to `columns`, and how many images the
 * last tile stands for as "+N" when they don't fit (itself included).
 */
export function galleryFold(tiles: number, columns: number): { columns: number; more: number } {
	return { columns: Math.min(tiles, columns), more: tiles > columns ? tiles - columns + 1 : 0 };
}
