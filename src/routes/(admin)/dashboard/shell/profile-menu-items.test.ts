import { describe, expect, it } from "vitest";
import type { AuthUser } from "$lib/types";
import { profileMenuItems, roleLabel } from "./profile-menu-items";

const user = (over: Partial<AuthUser> = {}): AuthUser => ({
	osu_id: 7,
	role: "owner",
	translator: false,
	username: "nyash",
	player_id: "p1" as AuthUser["player_id"],
	avatar_url: "",
	hue: null,
	use_my_color: false,
	...over
});

describe("profileMenuItems", () => {
	it("links the player page, its settings and the osu! profile", () => {
		const items = profileMenuItems(user());
		expect(items.map((i) => i.id)).toEqual(["page", "settings", "osu"]);
		expect(items[1].href.endsWith("?tab=settings")).toBe(true);
		expect(items[2]).toMatchObject({ href: "https://osu.ppy.sh/users/7", external: true });
	});

	it("leaves out the page links for someone with no player page", () => {
		expect(profileMenuItems(user({ player_id: null })).map((i) => i.id)).toEqual(["osu"]);
	});
});

describe("roleLabel", () => {
	it("names the role", () => {
		expect(roleLabel(user({ role: "moderator" }))).toBe("dashboard.role.moderator");
	});

	it("says Translator for the badge with no role", () => {
		expect(roleLabel(user({ role: null, translator: true }))).toBe("dashboard.role.translator");
	});
});
