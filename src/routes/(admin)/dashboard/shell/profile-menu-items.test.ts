import { describe, expect, it } from "vitest";
import { openSettings } from "$lib/settings/launcher";
import type { AuthUser } from "$lib/types";
import { profileMenuItems, roleLabel } from "./profile-menu-items";

const user = (over: Partial<AuthUser> = {}): AuthUser => ({
	osu_id: 7,
	role: "owner",
	translator: false,
	username: "nyash",
	player_id: "p1" as AuthUser["player_id"],
	avatar_url: "",
	look: { hue: null, chroma: 1, theme: null },
	use_my_color: false,
	replace_others: false,
	...over
});

describe("profileMenuItems", () => {
	it("links the player page, opens Settings and links the osu! profile", () => {
		const items = profileMenuItems(user());
		expect(items.map((i) => i.id)).toEqual(["page", "settings", "osu"]);
		expect(items[1]).toMatchObject({ onSelect: openSettings });
		expect(items[2]).toMatchObject({
			href: "https://osu.ppy.sh/users/7",
			external: true
		});
	});

	it("leaves out the page link for someone with no player page", () => {
		expect(profileMenuItems(user({ player_id: null })).map((i) => i.id)).toEqual([
			"settings",
			"osu"
		]);
	});
});

describe("roleLabel", () => {
	it("says Translator for the badge with no role", () => {
		expect(roleLabel(user({ role: null, translator: true }))).toBe("dashboard.role.translator");
	});
});
