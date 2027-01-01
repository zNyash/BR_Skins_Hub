// Which API writes empty the cached public pages (see cache.ts). Every new
// profile view is a write too, so clearing on all of them would leave the cache mostly empty.

/** Writes that never change what the cached pages show; each covers the routes under it too.
 * Anything not listed clears, so a route missing here costs a few extra reads, not stale pages. */
const WRITES_THAT_KEEP_THE_CACHE = [
	// The counts may lag by up to an hour; clearing here would empty the cache on every visit.
	"/api/players/[id]/views",
	"/api/skins/[id]/download",
	"/api/me/inbox",
	"/api/me/locale",
	"/api/me/sessions",
	"/api/me/skin-requests",
	"/api/reports",
	"/api/roadmap",
	"/api/sessions",
	"/api/translations",
	"/api/uploadthing"
];

const isRefused = (status: number) => status >= 400 && status < 500;

/** A crash (5xx) still clears: the change may have been saved before it. */
export function writeClearsCache(method: string, routeId: string | null, status: number): boolean {
	if (method === "GET" || !routeId?.startsWith("/api/") || isRefused(status)) return false;
	return !WRITES_THAT_KEEP_THE_CACHE.some(
		(route) => routeId === route || routeId.startsWith(`${route}/`)
	);
}
