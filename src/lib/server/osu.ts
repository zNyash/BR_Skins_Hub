import { error } from "@sveltejs/kit";
import { auth, v2 } from "osu-api-extended";
import { OSU_CLIENT_ID, OSU_CLIENT_SECRET } from "$env/static/private";
import { tRequest } from "$lib/i18n/server";

export type OsuProfile = {
	id: number;
	username: string;
	cover_url?: string;
	previous_usernames: string[];
};

export async function fetchOsuProfile(osuId: number): Promise<OsuProfile> {
	let profile: Awaited<ReturnType<typeof v2.users.details>>;
	try {
		await auth.login({
			type: "v2",
			client_id: Number(OSU_CLIENT_ID),
			client_secret: OSU_CLIENT_SECRET,
			scopes: ["public"]
		});
		profile = await v2.users.details({ user: osuId, key: "id" });
	} catch (e) {
		// osu! answers an unknown user with { "error": null }, which osu-api-extended throws as "empty error".
		if (e instanceof Error && e.message.includes("osu returned empty error")) {
			error(404, tRequest()("errors.osu.no_user", { id: String(osuId) }));
		}
		console.error("[osu] request failed", e);
		error(502, tRequest()("errors.osu.unreachable"));
	}

	if (!profile?.id) error(404, tRequest()("errors.osu.no_user", { id: String(osuId) }));

	return {
		id: profile.id,
		username: profile.username,
		cover_url: profile.cover_url,
		previous_usernames: profile.previous_usernames ?? []
	};
}
