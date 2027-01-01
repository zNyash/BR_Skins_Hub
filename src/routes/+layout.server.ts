import { api } from "$convex/_generated/api";
import { queryAsServer } from "$lib/server/convex";
import { osuAvatar } from "$lib/osu";
import type { AuthUser } from "$lib/types";
import { env } from "$env/dynamic/private";
import { ownerOsuId } from "$convex/lib/roles";
import { decodeNotice } from "$lib/login-notice";
import { COOKIE_OPTIONS, LOGIN_NOTICE_COOKIE } from "$lib/server/auth";
import { lookFromStored } from "$lib/look";
import { publicDictionary } from "$lib/i18n/core";

export async function load({ locals, depends, cookies }) {
	depends("app:locale");
	// Settings reloads this after a save, without reloading the page it sits over.
	depends("app:user");
	const { locale } = locals;
	const dict = publicDictionary(locals.dict);

	// Shown once: the note about an unusual login or an ended session.
	const raw = cookies.get(LOGIN_NOTICE_COOKIE);
	if (raw !== undefined) cookies.delete(LOGIN_NOTICE_COOKIE, COOKIE_OPTIONS);
	const notice = decodeNotice(raw);
	const login_notice = notice && { ...notice, owner_osu_id: ownerOsuId(env.OWNER_OSU_ID) };

	if (!locals.user) return { user: null, inbox: null, locale, dict, login_notice };

	const authUser = await queryAsServer(api.auth.getUser, { osu_id: locals.user.osu_id });
	// Only players with a profile get messages (their requests' answers).
	depends("app:inbox");
	const inbox = authUser?.player_id
		? await queryAsServer(api.inbox.mine, { actor_osu_id: locals.user.osu_id })
		: null;

	return {
		user: {
			osu_id: locals.user.osu_id,
			role: locals.user.role,
			translator: locals.user.translator,
			username: authUser?.username ?? null,
			player_id: authUser?.player_id ?? null,
			avatar_url: osuAvatar(locals.user.osu_id, authUser?.avatar_url),
			look: lookFromStored(authUser?.hue, authUser?.chroma_scale ?? undefined, authUser?.theme),
			use_my_color: !authUser?.site_hue_off,
			replace_others: authUser?.replace_others ?? false
		} satisfies AuthUser,
		inbox,
		locale,
		dict,
		login_notice
	};
}
