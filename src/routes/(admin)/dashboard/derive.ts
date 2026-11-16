import type { Doc, Id } from "$convex/_generated/dataModel";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { PLAYER_LIST, SKIN_LIST } from "$lib/hooks/list-query.svelte";
import type { Field, ListConfig } from "$lib/search/types";
import { presentCards } from "$lib/setup/setup";
import type { Device, SkinWithPlayers } from "$lib/types";
import { DEVICE_TYPES, type DeviceType } from "$convex/validators";

export type PlayerFilter = "no-skins" | "no-setup" | "not-synced";
export type SkinFilter = "no-players" | "no-images";
export type DeviceFilter = DeviceType;
export type EditorTab = "profile" | "skins" | "links" | "setup";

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

/** Number of setup cards (0-6) the player has filled in. */
export function setupFilled(player: Doc<"players">): number {
	return presentCards(player.setup).size;
}

/** Never synced from osu!, or not in the last 30 days. */
export function isStale(player: Doc<"players">, now: number): boolean {
	return player.synced_at === undefined || now - player.synced_at > STALE_AFTER_MS;
}

export const PLAYER_FILTERS: readonly {
	id: PlayerFilter;
	label: string;
	test: (
		p: Doc<"players">,
		ctx: { skinCounts: Map<Id<"players">, number>; now: number }
	) => boolean;
}[] = [
	{ id: "no-skins", label: "No skins", test: (p, ctx) => !ctx.skinCounts.get(p._id) },
	{ id: "no-setup", label: "No setup", test: (p) => setupFilled(p) === 0 },
	{ id: "not-synced", label: "Not synced", test: (p, ctx) => isStale(p, ctx.now) }
];

export const SKIN_FILTERS: readonly {
	id: SkinFilter;
	label: string;
	test: (s: SkinWithPlayers) => boolean;
}[] = [
	{ id: "no-players", label: "No players", test: (s) => s.players.length === 0 },
	{ id: "no-images", label: "No images", test: (s) => s.preview_images.length === 0 }
];

export const DEVICE_FILTERS: readonly {
	id: DeviceFilter;
	label: string;
	test: (d: Device) => boolean;
}[] = DEVICE_TYPES.map((type) => ({
	id: type,
	label: DEVICE_LABELS[type].many,
	test: (d: Device) => d.type === type
}));

export type PlayerListCtx = { skinCounts: Map<Id<"players">, number>; now: number };

/** The public players list plus `is:` (the filter chips); newest edits first. */
export const DASHBOARD_PLAYER_LIST: ListConfig<Doc<"players">, PlayerListCtx> = {
	...PLAYER_LIST,
	fields: [
		// Safe: the public list has no enum fields, the only kind that reads the context.
		...(PLAYER_LIST.fields as readonly Field<Doc<"players">, PlayerListCtx>[]),
		{
			key: "is",
			kind: "enum",
			values: PLAYER_FILTERS.map((f) => ({ value: f.id, label: f.label, test: f.test }))
		}
	],
	defaultSort: "updated",
	// The layouts add an href that keeps `?q=`; the public page link doesn't belong here.
	href: undefined
};

/** Also finds skins by author and by the players using them (old usernames too). */
export const DASHBOARD_SKIN_LIST: ListConfig<SkinWithPlayers> = {
	...SKIN_LIST,
	keys: ["name", "author", "tags", "players.name", "players.previous_usernames"],
	fields: [
		...SKIN_LIST.fields,
		{
			key: "is",
			kind: "enum",
			values: SKIN_FILTERS.map((f) => ({ value: f.id, label: f.label, test: f.test }))
		},
		{
			key: "player",
			kind: "text",
			get: (s) => s.players.flatMap((p) => [p.name, ...(p.previous_usernames ?? [])])
		}
	],
	defaultSort: "updated",
	// The layouts add an href that keeps `?q=`; the public page link doesn't belong here.
	href: undefined
};

export function parseTab(v: string | null): EditorTab {
	return TABS.find((t) => t === v) ?? "profile";
}

type Recent = { kind: "player"; doc: Doc<"players"> } | { kind: "skin"; doc: SkinWithPlayers };

/** The `n` most recently edited players and skins together, newest first; undated ones last. */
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

/**
 * Same page and params, only `?tab=` (or `?q=`) differs: switching tabs shouldn't reset the editor.
 * `?q=` is ignored because typing rewrites it with a shallow replaceState, which leaves the router's
 * idea of the current URL (the `from` side) behind.
 */
export function onlyTabChanged(from: URL, to: URL): boolean {
	if (from.pathname !== to.pathname) return false;
	const strip = (u: URL) => {
		const p = new URLSearchParams(u.search);
		p.delete("tab");
		p.delete("q");
		p.sort();
		return p.toString();
	};
	return strip(from) === strip(to);
}

/**
 * What to do with a navigation while an editor is open: "block" cancels it and shakes the bar;
 * "leave" (close/reload/external) only cancels, which makes the browser show its own prompt.
 * Unsaved changes or a pending save block everything except a tab switch on the same page.
 */
export function shouldBlock(nav: {
	dirty: boolean;
	saving: boolean;
	type: string;
	from: URL | null;
	to: URL | null;
}): "allow" | "block" | "leave" {
	if (!nav.dirty && !nav.saving) return "allow";
	if (nav.from && nav.to && onlyTabChanged(nav.from, nav.to)) return "allow";
	return nav.type === "leave" ? "leave" : "block";
}

/** Short relative time for list rows: "just now", "5 min ago", "3 h ago", "2 d ago", "4 mo ago", "1 y ago". */
export function timeAgo(time: number, now: number): string {
	const min = Math.floor((now - time) / 60000);
	if (min < 1) return "just now";
	if (min < 60) return `${min} min ago`;
	const h = Math.floor(min / 60);
	if (h < 24) return `${h} h ago`;
	const d = Math.floor(h / 24);
	if (d < 30) return `${d} d ago`;
	const mo = Math.floor(d / 30);
	return mo < 12 ? `${mo} mo ago` : `${Math.floor(d / 365)} y ago`;
}

/**
 * The link to another editor tab of the page at `url`, carrying the list's current search. `url`
 * can be stale on `?q=` (a shallow replaceState doesn't update `page.url`), so `query` replaces it.
 */
export function editorTabHref(url: URL, tab: EditorTab, query: string): string {
	const params = new URLSearchParams(url.search);
	if (query) params.set("q", query);
	else params.delete("q");
	params.set("tab", tab);
	return `${url.pathname}?${params}`;
}

/** A tablet's full area, "152 × 95 mm", or null when a size is missing. */
export function formatArea(d: { full_w?: number; full_h?: number }): string | null {
	return d.full_w && d.full_h ? `${d.full_w} × ${d.full_h} mm` : null;
}

/** The status line under the Devices header: how the last OpenTabletDriver sync went. */
export function syncSummary(
	run: Doc<"deviceSync"> | null,
	now: number
): { text: string; error: boolean } {
	if (!run) return { text: "Never synced with OpenTabletDriver", error: false };
	if (!run.ok) return { text: `Last sync failed: ${run.error ?? "unknown error"}`, error: true };
	const skipped = run.skipped.length > 0 ? ` · ${run.skipped.length} skipped` : "";
	return {
		text: `Synced with OpenTabletDriver ${timeAgo(run.ran_at, now)} · ${run.added} added, ${run.updated} updated${skipped}`,
		error: false
	};
}
