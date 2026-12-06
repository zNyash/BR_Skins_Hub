/** How many skins each player shows on their page (hidden ones left out), by osu! id. */
export function skinCounts(
	skins: readonly { players: readonly { osu_id: number; hidden: boolean }[] }[]
): Map<number, number> {
	const counts = new Map<number, number>();
	for (const skin of skins) {
		for (const p of skin.players) {
			if (!p.hidden) counts.set(p.osu_id, (counts.get(p.osu_id) ?? 0) + 1);
		}
	}
	return counts;
}
