/** An osu! id from what the Owner typed: a number as is, else a player on the site with that name. */
export function findOsuId(
	typed: string,
	players: readonly { name: string; osu_id: number; previous_usernames?: string[] }[]
): number | null {
	const text = typed.trim();
	if (/^\d+$/.test(text)) return Number(text);
	const lower = text.toLowerCase();
	const match = players.filter(
		(p) =>
			p.name.toLowerCase() === lower ||
			(p.previous_usernames ?? []).some((n) => n.toLowerCase() === lower)
	);
	return match.length === 1 ? match[0].osu_id : null;
}
