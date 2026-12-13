import { DEVICE_TYPES, type DeviceType } from "$convex/validators";
import type { Doc, Id } from "$convex/_generated/dataModel";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { PLAYER_LIST, SKIN_HAS, SKIN_LIST } from "$lib/hooks/list-query.svelte";
import { presentCards } from "$lib/setup/setup";
import type { Field, ListConfig } from "$lib/search/types";
import type { Device, SkinWithPlayers } from "$lib/types";
import type { TKey } from "$lib/i18n/dict";
import { intlLocale, type Locale } from "$lib/i18n/core";
import { english, type Translate } from "$lib/i18n/english";
import { timeAgo as relativeTime } from "@brskins/ui/dates";

export type PlayerFilter = "no-skins" | "no-setup" | "not-synced";
export type SkinFilter = "no-players" | "no-images";
export type DeviceFilter = DeviceType;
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

export const PLAYER_FILTERS: readonly {
	id: PlayerFilter;
	/** A dictionary key. */
	label: TKey;
	test: (
		p: Doc<"players">,
		ctx: { skinCounts: Map<Id<"players">, number>; now: number }
	) => boolean;
}[] = [
	{
		id: "no-skins",
		label: "dashboard.filter.no_skins",
		test: (p, ctx) => !ctx.skinCounts.get(p._id)
	},
	{ id: "no-setup", label: "dashboard.filter.no_setup", test: (p) => setupFilled(p) === 0 },
	{ id: "not-synced", label: "dashboard.filter.not_synced", test: (p, ctx) => isStale(p, ctx.now) }
];

export const SKIN_FILTERS: readonly {
	id: SkinFilter;
	/** A dictionary key. */
	label: TKey;
	test: (s: SkinWithPlayers) => boolean;
}[] = [
	{ id: "no-players", label: "dashboard.filter.no_players", test: (s) => s.players.length === 0 },
	{
		id: "no-images",
		label: "dashboard.filter.no_images",
		test: (s) => s.preview_images.length === 0
	}
];

export const DEVICE_FILTERS: readonly {
	id: DeviceFilter;
	/** A dictionary key. */
	label: TKey;
	test: (d: Device) => boolean;
}[] = DEVICE_TYPES.map((type) => ({
	id: type,
	label: DEVICE_LABELS[type].many,
	test: (d: Device) => d.type === type
}));

export const DASHBOARD_PLAYER_LIST: ListConfig<Doc<"players">, PlayerListCtx> = {
	...PLAYER_LIST,
	fields: [
		// Safe: the public list has no enum fields, the only kind that reads the context.
		...(PLAYER_LIST.fields as readonly Field<Doc<"players">, PlayerListCtx>[]),
		{
			key: "is",
			kind: "enum",
			values: PLAYER_FILTERS.map((f) => ({ value: f.id, label: f.label, test: f.test })),
			description: "dashboard.filter.needs_attention",
			example: "is:no-skins"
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
			key: "is",
			kind: "enum",
			values: SKIN_FILTERS.map((f) => ({ value: f.id, label: f.label, test: f.test })),
			description: "dashboard.filter.needs_attention",
			example: "is:no-players"
		},
		{
			key: "player",
			kind: "text",
			get: (s) => s.players.flatMap((p) => [p.name, ...(p.previous_usernames ?? [])]),
			description: "dashboard.filter.used_by",
			example: "player:logemi"
		},
		SKIN_HAS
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
