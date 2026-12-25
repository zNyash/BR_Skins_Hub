import type { NavigationType } from "@sveltejs/kit";

/**
 * Whether the list on the next page plays its entrance: on a link from another page, not on Back
 * or Forward, not on a query change on the same page (search, profile tabs), and not while a
 * player's row or a skin card morphs into its page, which owns that motion.
 */
export function entrancePlays(
	type: NavigationType,
	from: URL | undefined,
	to: URL | undefined,
	morphing: boolean
): boolean {
	if (type === "popstate" || morphing) return false;
	return from?.pathname !== to?.pathname;
}
