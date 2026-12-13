import type { Infer } from "convex/values";
import { BADGE_IDS, type playerBadge } from "$convex/validators";
import type { Role } from "$convex/lib/roles";

export type BadgeId = (typeof BADGE_IDS)[number];
export type PlayerBadge = Infer<typeof playerBadge>;

export type BadgeInfo = {
	label: string;
	icon: string;
	/** A fixed oklch hue, so a badge looks the same on every profile whatever the page's color. */
	hue: number;
	/** What earned it, shown when the badge is opened. */
	description: string;
};

/** To add a badge: its id in BADGE_IDS (convex/validators.ts), then its look and meaning here. */
export const BADGES: Record<BadgeId, BadgeInfo> = {
	maintainer: {
		label: "Maintainer",
		icon: "code",
		hue: 150,
		description: "Writes code for the site and keeps helping with it"
	},
	contributor: {
		label: "Contributor",
		icon: "lightbulb",
		hue: 110,
		description: "Suggested a feature that was built"
	},
	bug_hunter: {
		label: "Bug Hunter",
		icon: "bug",
		hue: 70,
		description: "Found a bug that got fixed"
	},
	supporter: {
		label: "Supporter",
		icon: "heart",
		hue: 350,
		description: "Supports the site with money"
	},
	translator: {
		label: "Translator",
		icon: "languages",
		hue: 260,
		description: "Helps translate the site"
	}
};

/** Staff badges aren't given by hand: they come from the person's role (Team page, OWNER_OSU_ID). */
export const STAFF: Record<Role, { label: string; icon: string; description: string }> = {
	owner: { label: "Owner", icon: "crown", description: "Made and runs the site" },
	admin: { label: "Admin", icon: "shield", description: "Runs the site: ask them for help" },
	moderator: {
		label: "Moderator",
		icon: "shield-check",
		description: "Keeps an eye on the site: ask them for help"
	}
};

export const MAX_TIER = 10;
const NUMERALS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"];

/** "III" for tier 3; empty for no tier or tier 1, so a badge without tiers reads as just its name. */
export function tierLabel(tier?: number): string {
	return tier && tier > 1 ? (NUMERALS[tier - 1] ?? String(tier)) : "";
}

/** A player's badges in display order (BADGE_IDS), whatever order they were given in. */
export function sortedBadges(badges: readonly PlayerBadge[] | undefined): PlayerBadge[] {
	return [...(badges ?? [])].sort((a, b) => BADGE_IDS.indexOf(a.id) - BADGE_IDS.indexOf(b.id));
}

/** Gives or takes a badge; given badges start without a tier. */
export function withBadge(list: readonly PlayerBadge[], id: BadgeId, on: boolean): PlayerBadge[] {
	const rest = list.filter((b) => b.id !== id);
	return sortedBadges(on ? [...rest, { id }] : rest);
}

/** Sets a given badge's tier; 1 or nothing means no tier. */
export function withTier(list: readonly PlayerBadge[], id: BadgeId, tier: number | null) {
	return list.map((b) =>
		b.id !== id ? b : tier && tier > 1 ? { id, tier: Math.min(Math.round(tier), MAX_TIER) } : { id }
	);
}
