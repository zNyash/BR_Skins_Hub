import { json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { COOKIE_OPTIONS } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { createRateLimiter } from "$lib/server/rate-limit";
import type { RequestHandler } from "./$types";

const LOCK_COOKIE = "download_counted";
const LOCK_SECONDS = 60 * 60;

const rateLimiter = createRateLimiter({ key: "skin-downloads", maxRequests: 5, windowMs: 60_000 });
const hourlyLock = createRateLimiter({
	key: "skin-download-lock",
	maxRequests: 1,
	windowMs: LOCK_SECONDS * 1000
});

/**
 * Counts a download, at most once an hour per visitor and skin. The cookie remembers it across
 * server instances; the in-memory lock (by IP) covers quick clicks sent before the cookie is
 * back, and visitors without cookies. The file itself comes from its own link, never blocked here.
 */
export const POST: RequestHandler = async (event) => {
	if (event.cookies.get(LOCK_COOKIE)) return json({ counted: false });

	rateLimiter.check(event);
	if (!hourlyLock.allow(event, event.params.id)) return json({ counted: false });

	await mutateAsServer(api.skins.incrementDownloads, { id: event.params.id });
	// Sent back to this skin's route only, so each skin has its own lock.
	event.cookies.set(LOCK_COOKIE, "1", {
		...COOKIE_OPTIONS,
		path: event.url.pathname,
		maxAge: LOCK_SECONDS
	});
	return json({ counted: true });
};
