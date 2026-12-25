import { can } from "$convex/lib/roles";
import { error } from "@sveltejs/kit";
import { tRequest } from "$lib/i18n/server";
import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { requireUser } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { fetchOsuProfile } from "$lib/server/osu";
import { createRateLimiter } from "$lib/server/rate-limit";
import { osuId } from "$lib/server/schemas";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const rateLimiter = createRateLimiter({ key: "player-sync", maxRequests: 3, windowMs: 60_000 });

const SyncBody = v.object({ osu_id: osuId });

export const POST: RequestHandler = async (event) => {
	const user = requireUser(event);
	if (!can(user.role, "content.edit")) rateLimiter.check(event);
	const { osu_id } = await parseBody(event.request, SyncBody);

	const profile = await fetchOsuProfile(osu_id);
	const player = await mutateAsServer(api.players.syncFromOsu, {
		osu_id,
		name: profile.username,
		cover_url: profile.cover_url,
		avatar_url: profile.avatar_url,
		previous_usernames: profile.previous_usernames,
		only_if_exists: true
	});
	if (!player) error(404, tRequest()("errors.player.not_found"));

	return new Response(null, { status: 204 });
};
