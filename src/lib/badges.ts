import type { Infer } from "convex/values";
import { BADGE_IDS, type playerBadge } from "$convex/validators";
import type { Role } from "$convex/lib/roles";
import type { TKey } from "$lib/i18n/dict";

export type BadgeId = (typeof BADGE_IDS)[number];
export type PlayerBadge = Infer<typeof playerBadge>;

export type BadgeInfo = {
	labelKey: TKey;
	icon: string;
	/** A fixed oklch hue, so a badge looks the same on every profile whatever the page's color. */
	hue: number;
	/** What earned it, shown when the badge is opened. */
	descriptionKey: TKey;
};

/**
 * To add a badge: its id in BADGE_IDS (convex/validators.ts), its look here, then its name and
 * meaning as `public.badge.<id>.label` / `.description` in the dictionaries.
 */
export const BADGES: Record<BadgeId, BadgeInfo> = {
	maintainer: {
		labelKey: "public.badge.maintainer.label",
		icon: "code",
		hue: 150,
		descriptionKey: "public.badge.maintainer.description"
	},
	contributor: {
		labelKey: "public.badge.contributor.label",
		icon: "lightbulb",
		hue: 110,
		descriptionKey: "public.badge.contributor.description"
	},
	bug_hunter: {
		labelKey: "public.badge.bug_hunter.label",
		icon: "bug",
		hue: 70,
		descriptionKey: "public.badge.bug_hunter.description"
	},
	supporter: {
		labelKey: "public.badge.supporter.label",
		icon: "heart",
		hue: 350,
		descriptionKey: "public.badge.supporter.description"
	},
	translator: {
		labelKey: "public.badge.translator.label",
		icon: "languages",
		hue: 260,
		descriptionKey: "public.badge.translator.description"
	}
};

/** Staff badges aren't given by hand: they come from the person's role (Team page, OWNER_OSU_ID). */
const STAFF_HUE = 230;
export const STAFF: Record<Role, BadgeInfo> = {
	owner: {
		labelKey: "public.staff.owner.label",
		icon: "crown",
		hue: STAFF_HUE,
		descriptionKey: "public.staff.owner.description"
	},
	admin: {
		labelKey: "public.staff.admin.label",
		icon: "shield",
		hue: STAFF_HUE,
		descriptionKey: "public.staff.admin.description"
	},
	moderator: {
		labelKey: "public.staff.moderator.label",
		icon: "shield-check",
		hue: STAFF_HUE,
		descriptionKey: "public.staff.moderator.description"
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
