// No Convex server imports, so the dashboard can sort the same way as the server.
export function sortPlayerSkins<T extends { position?: number; skin: { _creationTime: number } }>(
	entries: readonly T[]
): T[] {
	return [...entries].sort((a, b) => {
		if (a.position !== undefined && b.position !== undefined) return a.position - b.position;
		if (a.position !== undefined) return -1;
		if (b.position !== undefined) return 1;
		return b.skin._creationTime - a.skin._creationTime;
	});
}

export function isSameSet<T>(current: readonly T[], wanted: readonly T[]): boolean {
	const set = new Set(wanted);
	return (
		set.size === wanted.length &&
		wanted.length === current.length &&
		current.every((id) => set.has(id))
	);
}
