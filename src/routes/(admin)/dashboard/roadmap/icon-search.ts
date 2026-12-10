export { isIconName } from "$convex/lib/roadmap";

/** Icon names matching a query: names that start with it first, then ones that contain it. */
export function searchIcons(names: readonly string[], query: string, limit = 96): string[] {
	const q = query.trim().toLowerCase().replace(/\s+/g, "-");
	if (!q) return names.slice(0, limit);
	const starts = names.filter((n) => n.startsWith(q));
	const contains = names.filter((n) => !n.startsWith(q) && n.includes(q));
	return [...starts, ...contains].slice(0, limit);
}
