import type { TKey } from "$lib/i18n/dict";
import { playerPath } from "$lib/paths";
import type { AuthUser } from "$lib/types";

export type MenuItem = {
	id: "page" | "settings" | "osu";
	href: string;
	external?: boolean;
	/** A dictionary key. */
	label: TKey;
	icon: string;
};

/** The profile menu's links, like the site's user menu. Language, Back to site and Log out follow them. */
export function profileMenuItems(user: AuthUser): MenuItem[] {
	const items: MenuItem[] = [];
	if (user.player_id) {
		const page = playerPath(user.osu_id);
		items.push(
			{ id: "page", href: page, label: "public.user.skin_page", icon: "user-round" },
			{
				id: "settings",
				href: `${page}?settings=links`,
				label: "public.user.settings",
				icon: "settings"
			}
		);
	}
	items.push({
		id: "osu",
		href: `https://osu.ppy.sh/users/${user.osu_id}`,
		external: true,
		label: "public.user.osu_profile",
		icon: "simple-icons:osu"
	});
	return items;
}

export function roleLabel(user: AuthUser): TKey {
	return user.role ? `dashboard.role.${user.role}` : "dashboard.role.translator";
}
