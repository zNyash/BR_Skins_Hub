import { DEVICE_TYPES, type DeviceType } from "$convex/validators";
import type { Doc, Id } from "$convex/_generated/dataModel";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { PLAYER_HAS, PLAYER_LIST, SKIN_HAS, SKIN_LIST } from "$lib/hooks/list-query.svelte";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import { presentCards } from "$lib/setup/setup";
import type { Field, ListConfig } from "$lib/search/types";
import type { SkinWithPlayers } from "$lib/types";
import type { TKey } from "$lib/i18n/dict";
import { intlLocale, type Locale } from "$lib/i18n/core";
import { english, type Translate } from "$lib/i18n/english";
import { timeAgo as relativeTime } from "@brskins/ui/dates";

/** A filter chip over a dashboard list: clicking it toggles `token` in the search. */
export type Chip = {
	id: string;
	/** A dictionary key. */
	label: TKey;
	token: string;
	/** Tokens this chip replaces when turned on (its rivals in the same group). */
	exclusive?: readonly string[];
};
export type EditorTab = "profile" | "skins" | "links" | "setup";

export type PlayerListCtx = { skinCounts: Map<Id<"players">, number>; now: number };

type Recent = { kind: "player"; doc: Doc<"players"> } | { kind: "skin"; doc: SkinWithPlayers };

const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
const TABS: readonly EditorTab[] = ["profile", "skins", "links", "setup"];

/** How many skins each player uses. Players on no skin are absent (use `?? 0`). */
export function skinCountByPlayer(skins: SkinWithPlayers[]): Map<Id<"players">, number> {
	const counts = new Map<Id<"players">, number>();
	for (const skin of skins) {
		for (const p of skin.players) counts.set(p._id, (counts.get(p._id) ?? 0) + 1);
	}
	return counts;
}

export function setupFilled(player: Doc<"players">): number {
	return presentCards(player.setup).size;
}

export function isStale(player: Doc<"players">, now: number): boolean {
	return player.synced_at === undefined || now - player.synced_at > STALE_AFTER_MS;
}

export const PLAYER_CHIPS: readonly Chip[] = [
	{ id: "no-skins", label: "dashboard.filter.no_skins", token: "!has:skins" },
	{ id: "not-synced", label: "dashboard.filter.not_synced", token: "synced:before(30d)" },
	{
		id: "no-setup",
		label: "dashboard.filter.no_setup",
		token: "!has:setup",
		exclusive: ["has:setup"]
	},
	{
		id: "has-setup",
		label: "dashboard.filter.has_setup",
		token: "has:setup",
		exclusive: ["!has:setup"]
	}
];

export const SKIN_CHIPS: readonly Chip[] = [
	{ id: "no-players", label: "dashboard.filter.no_players", token: "!has:players" },
	{ id: "no-images", label: "dashboard.filter.no_images", token: "!has:images" }
];

export const DEVICE_TYPE_CHIPS: readonly Chip[] = DEVICE_TYPES.map((type: DeviceType) => ({
	id: type,
	label: DEVICE_LABELS[type].many,
	token: `type:${type}`,
	exclusive: DEVICE_TYPES.filter((other) => other !== type).map((other) => `type:${other}`)
}));

export const DEVICE_IMAGE_CHIPS: readonly Chip[] = [
	{
		id: "has-image",
		label: "dashboard.filter.has_image",
		token: "has:image",
		exclusive: ["!has:image"]
	},
	{
		id: "no-image",
		label: "dashboard.filter.no_images",
		token: "!has:image",
		exclusive: ["has:image"]
	}
];

/** How many items a chip's token keeps, counted the way the search counts. */
export function countMatches<T, C>(
	items: readonly T[],
	token: string,
	list: ListConfig<T, C>,
	ctx: C
): number {
	return applyQuery(items, parseQuery(token, list), list, ctx).length;
}

export const DASHBOARD_PLAYER_LIST: ListConfig<Doc<"players">, PlayerListCtx> = {
	...PLAYER_LIST,
	fields: [
		// Safe: no public field reads the context. Its has: is replaced below.
		...(PLAYER_LIST.fields.filter((f) => f.key !== "has") as readonly Field<
			Doc<"players">,
			PlayerListCtx
		>[]),
		{
			...PLAYER_HAS,
			things: [
				...PLAYER_HAS.things,
				{
					value: "skins",
					label: "dashboard.filter.has.skins",
					test: (p, ctx) => (ctx.skinCounts.get(p._id) ?? 0) > 0
				}
			],
			description: "dashboard.filter.player_has",
			example: "!has:skins"
		},
		{
			key: "synced",
			kind: "date",
			// Never synced reads as the distant past, so it is "before" any date.
			get: (p) => p.synced_at ?? -Infinity,
			description: "dashboard.filter.synced",
			example: "synced:before(30d)"
		}
	],
	defaultSort: "updated",
	// The layouts add an href that keeps `?q=`; the public page link doesn't belong here.
	href: undefined
};

export const DASHBOARD_SKIN_LIST: ListConfig<SkinWithPlayers> = {
	...SKIN_LIST,
	keys: ["name", "author", "tags", "players.name", "players.previous_usernames"],
	fields: [
		...SKIN_LIST.fields,
		{
			key: "player",
			kind: "text",
			get: (s) => s.players.flatMap((p) => [p.name, ...(p.previous_usernames ?? [])]),
			description: "dashboard.filter.used_by",
			example: "player:logemi"
		},
		{
			...SKIN_HAS,
			things: [
				...SKIN_HAS.things,
				{
					value: "images",
					label: "dashboard.filter.has.images",
					test: (s: SkinWithPlayers) => s.preview_images.length > 0
				}
			]
		}
	],
	defaultSort: "updated",
	// The layouts add an href that keeps `?q=`; the public page link doesn't belong here.
	href: undefined
};

export function parseTab(v: string | null): EditorTab {
	return TABS.find((t) => t === v) ?? "profile";
}

export function recentlyEdited(
	players: Doc<"players">[],
	skins: SkinWithPlayers[],
	n: number
): Recent[] {
	const all: Recent[] = [
		...players.map((doc) => ({ kind: "player" as const, doc })),
		...skins.map((doc) => ({ kind: "skin" as const, doc }))
	];
	const time = (r: Recent) => r.doc.updated_at ?? -Infinity;
	// Compare instead of subtracting: -Infinity - -Infinity is NaN.
	return all.sort((a, b) => (time(a) < time(b) ? 1 : time(a) > time(b) ? -1 : 0)).slice(0, n);
}

/** "5 minutes ago" in the visitor's language; `justNow` under a minute. */
export function timeAgo(
	time: number,
	now: number,
	locale: Locale = "en",
	justNow = "just now"
): string {
	return relativeTime(time, now, intlLocale(locale), justNow);
}

export function formatArea(d: { full_w?: number; full_h?: number }): string | null {
	return d.full_w && d.full_h ? `${d.full_w} × ${d.full_h} mm` : null;
}

export function syncSummary(
	run: Doc<"deviceSync"> | null,
	now: number,
	t: Translate = english,
	locale: Locale = "en"
): { text: string; error: boolean } {
	if (!run) return { text: t("dashboard.devices.sync.never"), error: false };
	if (!run.ok) {
		const error = run.error ?? t("dashboard.devices.sync.unknown_error");
		return { text: t("dashboard.devices.sync.failed", { error }), error: true };
	}
	const params = {
		ago: timeAgo(run.ran_at, now, locale, t("common.just_now")),
		added: run.added,
		updated: run.updated,
		skipped: run.skipped.length
	};
	return {
		text: t(
			run.skipped.length > 0
				? "dashboard.devices.sync.done_skipped"
				: "dashboard.devices.sync.done",
			params
		),
		error: false
	};
}
