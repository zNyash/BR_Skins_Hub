import { api } from "$convex/_generated/api";
import { isAdmin } from "$lib/server/auth";
import { queryAsServer } from "$lib/server/convex";
import type { AuthUser } from "$lib/types";
import { osuAvatar } from "$lib/osu";

export async function load({ locals }) {
	if (!locals.user) return { user: null };

	const authUser = await queryAsServer(api.auth.getUser, { osu_id: locals.user.osu_id });

	return {
		user: {
			osu_id: locals.user.osu_id,
			is_admin: isAdmin(locals.user.osu_id),
			username: authUser?.username ?? null,
			player_id: authUser?.player_id ?? null,
			avatar_url: osuAvatar(locals.user.osu_id),
			hue: authUser?.hue ?? null,
			use_my_color: !authUser?.site_hue_off
		} satisfies AuthUser
	};
}
