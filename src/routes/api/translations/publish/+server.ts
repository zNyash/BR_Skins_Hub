import { error, json } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import type { PublishStatus, PublishSummary } from "$lib/i18n/review";
import { tRequest } from "$lib/i18n/server";
import { requirePermission } from "$lib/server/auth";
import { mutateAsServer, queryAsServer } from "$lib/server/convex";
import { publishRepo } from "$lib/server/github";
import { publishFixes, type PublishResult } from "$lib/server/publish-translations";
import type { RequestHandler } from "./$types";

/** Whether publishing is set up here, and the open pull request's link. */
export const GET: RequestHandler = async (event) => {
	requirePermission(event, "translations.publish");
	const repo = publishRepo();
	if (!repo) return json({ available: false, url: null } satisfies PublishStatus);

	let url: string | null = null;
	try {
		url = await repo.openPullRequest();
	} catch (e) {
		// Publishing may still work, and says so itself if it doesn't.
		console.error("[i18n] couldn't look up the translations pull request", e);
	}
	return json({ available: true, url } satisfies PublishStatus);
};

/** Opens or updates the pull request with the waiting fixes. Merging it puts them live. */
export const POST: RequestHandler = async (event) => {
	const actor = { actor_osu_id: requirePermission(event, "translations.publish").osu_id };
	const repo = publishRepo();
	if (!repo) error(503, tRequest()("errors.translation_publish_unavailable"));

	const fixes = await queryAsServer(api.translations.fixes, actor);
	let result: PublishResult;
	try {
		result = await publishFixes(fixes, repo);
	} catch (e) {
		console.error("[i18n] couldn't publish the translation fixes", e);
		error(502, tRequest()("errors.translation_publish_failed"));
	}

	const { url, sent, skipped } = result;
	if (sent.length) await mutateAsServer(api.translations.markSent, { ...actor, sent });
	return json({ url, sent: sent.length, skipped } satisfies PublishSummary);
};
