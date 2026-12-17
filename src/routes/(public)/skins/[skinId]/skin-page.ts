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
