import { error } from "@sveltejs/kit";
import { auth, v2 } from "osu-api-extended";
import { OSU_CLIENT_ID, OSU_CLIENT_SECRET } from "$env/static/private";
import { tRequest } from "$lib/i18n/server";

export type OsuProfile = {
	id: number;
	username: string;
	cover_url?: string;
	avatar_url?: string;
	previous_usernames: string[];
};

type OsuUser = Awaited<ReturnType<typeof v2.users.details>>;

type V2Login = Extract<Parameters<typeof auth.login>[0], { type: "v2" }>;

// Logging in is an osu! request too, so one token serves every call until shortly before it expires.
const RENEW_BEFORE_MS = 60_000;
let savedToken: { value: string; renewAt: number } | null = null;

async function osuToken(): Promise<string> {
	if (savedToken && Date.now() < savedToken.renewAt) return savedToken.value;
	const session = await auth.login<V2Login>({
		type: "v2",
		client_id: Number(OSU_CLIENT_ID),
		client_secret: OSU_CLIENT_SECRET,
		scopes: ["public"]
	});
	savedToken = {
		value: session.access_token,
		renewAt: Date.now() + session.expires_in * 1000 - RENEW_BEFORE_MS
	};
	return savedToken.value;
}

async function fetchUser(osuId: number): Promise<OsuUser> {
	let profile: OsuUser;
	try {
		// Passed in, not left to the library: people signing in replace the one it keeps.
		const authKey = await osuToken();
		profile = await v2.users.details({ user: osuId, key: "id" }, { authKey });
	} catch (e) {
		// osu! answers an unknown user with { "error": null }, which osu-api-extended throws as "empty error".
		if (e instanceof Error && e.message.includes("osu returned empty error")) {
			error(404, tRequest()("errors.osu.no_user", { id: String(osuId) }));
		}
		// osu! may have revoked the token: the next call logs in again.
		savedToken = null;
		console.error("[osu] request failed", e);
		error(502, tRequest()("errors.osu.unreachable"));
	}

	if (!profile?.id) error(404, tRequest()("errors.osu.no_user", { id: String(osuId) }));
	return profile;
}

export async function fetchOsuProfile(osuId: number): Promise<OsuProfile> {
	const profile = await fetchUser(osuId);
	return {
		id: profile.id,
		username: profile.username,
		cover_url: profile.cover_url,
		avatar_url: profile.avatar_url,
		previous_usernames: profile.previous_usernames ?? []
	};
}

/** The player's osu! userpage as typed (BBCode); empty when they have none. */
export async function fetchOsuPage(osuId: number): Promise<string> {
	const profile = await fetchUser(osuId);
	return profile.page?.raw ?? "";
}
