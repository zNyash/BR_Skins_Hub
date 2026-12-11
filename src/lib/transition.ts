// How a navigation animates (layout.css): "page" rises in, "same-page" just crossfades.
// The rise is for going somewhere new; where part of the screen stays put (a page's tabs, the
// dashboard's rail and panes) it made everything jump, so those crossfade.
export type TransitionKind = "page" | "same-page";

const inDashboard = (url: URL) =>
	url.pathname === "/dashboard" || url.pathname.startsWith("/dashboard/");

export function transitionKind(from: URL | undefined, to: URL | undefined): TransitionKind {
	if (!from || !to) return "page";
	if (from.pathname === to.pathname) return "same-page";
	return inDashboard(from) && inDashboard(to) ? "same-page" : "page";
}
