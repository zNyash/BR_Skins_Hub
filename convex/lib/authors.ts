import type { Doc } from "../_generated/dataModel";

type Named = Pick<Doc<"players">, "name" | "osu_id" | "previous_usernames">;

export type AuthorPart = { text: string; osu_id?: number };

/**
 * The player one name points at, matched like osu! names: case-insensitive, current name first,
 * then old names. Null when nobody matches, or when the name fits two players.
 */
export function findAuthor<T extends Named>(author: string | undefined, players: T[]): T | null {
	const name = author?.trim().toLowerCase();
	if (!name) return null;
	const by = (match: (p: T) => boolean) => {
		const found = players.filter(match);
		return found.length === 1 ? found[0] : found.length > 1 ? "ambiguous" : null;
	};
	const current = by((p) => p.name.toLowerCase() === name);
	if (current) return current === "ambiguous" ? null : current;
	const old = by((p) => (p.previous_usernames ?? []).some((n) => n.toLowerCase() === name));
	return old === "ambiguous" ? null : old;
}

const PROFILE_URL = /^https?:\/\/osu\.ppy\.sh\/(?:users|u)\/(\d+)\/?$/;
// "a, b & c" and "a and b": the separators stay in the text as they were typed.
const SEPARATOR = /(\s*,\s*|\s+&\s+|\s+and\s+)/i;

/**
 * A skin's author text cut into names, each with the osu! id of the player it names when they're on
 * the site. An osu! profile URL shows as that player's name. Joined back, the text reads as typed.
 */
export function authorParts<T extends Named>(author: string, players: T[]): AuthorPart[] {
	return author.split(SEPARATOR).map((text, i) => {
		if (i % 2 === 1) return { text }; // a separator
		const id = text.trim().match(PROFILE_URL)?.[1];
		if (id) {
			const player = players.find((p) => p.osu_id === Number(id));
			return player ? { text: player.name, osu_id: player.osu_id } : { text };
		}
		const player = findAuthor(text, players);
		return player ? { text, osu_id: player.osu_id } : { text };
	});
}
