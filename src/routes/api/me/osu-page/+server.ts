import { error, json } from "@sveltejs/kit";
import { osuPageToBio } from "$lib/bio/import";
import { tRequest } from "$lib/i18n/server";
import { requireUser } from "$lib/server/auth";
import { fetchOsuPage } from "$lib/server/osu";
import { createRateLimiter } from "$lib/server/rate-limit";
import type { RequestHandler } from "./$types";

// Each import is an osu! API request, and the whole site shares 60 of those a minute.
const rateLimiter = createRateLimiter({
	key: "osu-page",
	maxRequests: 3,
	windowMs: 60_000,
	by: (event) => String(event.locals.user?.osu_id)
});

/** The session's own osu! userpage as BBCode, for the description editor's import. */
export const GET: RequestHandler = async (event) => {
	const user = requireUser(event);
	rateLimiter.check(event);
	const raw = await fetchOsuPage(user.osu_id);
	if (!raw.trim()) error(404, tRequest()("errors.osu.no_page"));
	return json({ raw: osuPageToBio(raw) });
};
