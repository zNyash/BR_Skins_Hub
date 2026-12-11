// How a navigation animates (layout.css): "page" rises in, "same-page" just crossfades.
// The rise is for going somewhere new; where part of the screen stays put (a page's tabs, the
// dashboard's rail and panes) it made everything jump, so those crossfade. "morph" is a "page"
// where a player row turns into the profile header (see morphPlayer).
export type TransitionKind = "page" | "same-page" | "morph";

const inDashboard = (url: URL) =>
	url.pathname === "/dashboard" || url.pathname.startsWith("/dashboard/");

export function transitionKind(from: URL | undefined, to: URL | undefined): TransitionKind {
	if (!from || !to) return "page";
	if (from.pathname === to.pathname) return "same-page";
	return inDashboard(from) && inDashboard(to) ? "same-page" : "page";
}

const PROFILE = /^\/player\/(\d+)$/;

// The player whose list row and profile header morph into each other: only between the players
// list and a profile, both ways. Profile to profile would blend two players, so it never morphs.
export function morphPlayer(from: URL | undefined, to: URL | undefined): number | null {
	if (!from || !to) return null;
	const profile = from.pathname === "/" ? to.pathname : to.pathname === "/" ? from.pathname : null;
	const match = profile?.match(PROFILE);
	return match ? Number(match[1]) : null;
}
