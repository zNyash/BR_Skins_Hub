/**
 * The player's osu! avatar: the versioned address saved at their last login, so a new avatar shows
 * instead of a cached old one, else the plain one (cached for a month).
 */
export function osuAvatar(osu_id: number, saved?: string | null): string {
	if (saved?.startsWith("https://a.ppy.sh/")) return saved;
	return `https://a.ppy.sh/${osu_id}`;
}

export function parseOsuId(input: string): number | null {
	const value = input.trim();
	const match = /^\d+$/.test(value)
		? value
		: value.match(/^(?:https?:\/\/)?osu\.ppy\.sh\/(?:users|u)\/(\d+)/)?.[1];

	const id = Number(match);
	return match && id > 0 ? id : null;
}
