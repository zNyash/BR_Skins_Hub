import { api } from "$convex/_generated/api";
import { queryAsServer } from "$lib/server/convex";
import { osuAvatar } from "$lib/osu";
import type { AuthUser } from "$lib/types";

export async function load({ locals, depends }) {
	depends("app:locale");
	const { locale, dict } = locals;
	if (!locals.user) return { user: null, locale, dict };

	const authUser = await queryAsServer(api.auth.getUser, { osu_id: locals.user.osu_id });

	return {
		user: {
			osu_id: locals.user.osu_id,
			role: locals.user.role,
			translator: locals.user.translator,
			username: authUser?.username ?? null,
			player_id: authUser?.player_id ?? null,
			avatar_url: osuAvatar(locals.user.osu_id),
			hue: authUser?.hue ?? null,
			use_my_color: !authUser?.site_hue_off
		} satisfies AuthUser,
		locale,
		dict
	};
}
