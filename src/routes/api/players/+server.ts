import { error, json } from "@sveltejs/kit";
import { tRequest } from "$lib/i18n/server";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { HOUR, browserCache } from "$lib/browser-cache";
import { requirePermission } from "$lib/server/auth";
import { convex, mutateAsServer } from "$lib/server/convex";
import { fetchOsuProfile } from "$lib/server/osu";
import { osuId } from "$lib/server/schemas";
import { listPublicPlayers } from "$lib/server/public-lists";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const CreatePlayerBody = v.object({ osu_id: osuId });

/** Creates a player from their osu! profile. An existing player is re-synced and returned with 200 (created: false). */
export const POST: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.edit");
	const { osu_id } = await parseBody(event.request, CreatePlayerBody);

	const existed = (await convex.query(api.players.get, { osu_id })) !== null;
	const profile = await fetchOsuProfile(osu_id);
	const player = await mutateAsServer(api.players.syncFromOsu, {
		osu_id,
		name: profile.username,
		cover_url: profile.cover_url,
		avatar_url: profile.avatar_url,
		previous_usernames: profile.previous_usernames,
		only_if_exists: false,
		added_by: admin.osu_id
	});
	// syncFromOsu leaves a deleted player deleted and returns nothing for it.
	if (!player) error(409, tRequest()("errors.player.deleted"));

	return json({ player, created: !existed }, { status: existed ? 200 : 201 });
};

/** The public list, the same for everyone. */
export const GET: RequestHandler = async ({ locals, isSubRequest, setHeaders }) => {
	// The page's own request doesn't know who's asking; the page sets its own headers.
	if (!locals.user && !isSubRequest) setHeaders(browserCache(HOUR));
	return json(await listPublicPlayers());
};
