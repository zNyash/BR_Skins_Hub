/** The players who edited their own page most recently, newest first. */
export function recentlyActive<T extends { edited_at?: number }>(
	players: T[],
	count = 8
): (T & { edited_at: number })[] {
	return players
		.filter((p): p is T & { edited_at: number } => p.edited_at !== undefined)
		.sort((a, b) => b.edited_at - a.edited_at)
		.slice(0, count);
}
