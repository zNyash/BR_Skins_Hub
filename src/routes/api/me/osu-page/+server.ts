import { error, json } from "@sveltejs/kit";
import { osuPageToBio } from "$lib/bio/import";
import { tRequest } from "$lib/i18n/server";
import { requireUser } from "$lib/server/auth";
import { fetchOsuPage } from "$lib/server/osu";
import type { RequestHandler } from "./$types";

/** The session's own osu! userpage as BBCode, for the description editor's import. */
export const GET: RequestHandler = async (event) => {
	const user = requireUser(event);
	const raw = await fetchOsuPage(user.osu_id);
	if (!raw.trim()) error(404, tRequest()("errors.osu.no_page"));
	return json({ raw: osuPageToBio(raw) });
};
