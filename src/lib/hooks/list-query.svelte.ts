import { resolve } from "$app/paths";
import Fuse from "fuse.js";
import { BADGE_IDS, DEVICE_TYPES } from "$convex/validators";
import { BADGES } from "$lib/badges";
import type { Doc } from "$convex/_generated/dataModel";
import { playerPath } from "$lib/paths";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { CARD_IDS, hasSetup, presentCards } from "$lib/setup/setup";
import { LINK_ICONS, type LinkType } from "$lib/links";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import type { Field, ListConfig, Sort } from "$lib/search/types";
import type { Device, PlayerSkin } from "$lib/types";

export type ListQuery<T, C = void> = ReturnType<typeof useListQuery<T, C>>;

// --- Shared fields and sorts ---
type Timestamps = { _creationTime: number; updated_at?: number };

// --- Hook ---
export function useListQuery<T, C = void>(
	list: () => readonly T[],
	config: ListConfig<T, C>,
	query: { value: string },
	ctx?: () => C
) {
	const parsed = $derived(parseQuery(query.value, config));
	const results = $derived(applyQuery(list(), parsed, config, ctx?.() as C));

	return {
		get results() {
			return results;
		},
		get parsed() {
			return parsed;
		},
		get items() {
			return list();
		},
		get ctx() {
			return ctx?.() as C;
		},
		caption: (item: T) => config.caption?.(item, parsed.text),
		config,
		query
	};
}
// Older documents have no updated_at yet, so fall back to when they were created.
const updatedAt = (d: Timestamps) => d.updated_at ?? d._creationTime;

const NEWEST = { asc: "oldest first", desc: "newest first" };
const MOST = { asc: "fewest first", desc: "most first" };

const byName = {
	key: "name",
	label: "Name",
	dir: "asc",
	words: { asc: "A–Z", desc: "Z–A" },
	compare: (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)
} satisfies Sort<{ name: string }>;

const byUpdated = {
	key: "updated",
	label: "Updated",
	dir: "desc",
	words: NEWEST,
	compare: (a: Timestamps, b: Timestamps) => updatedAt(a) - updatedAt(b)
} satisfies Sort<Timestamps>;

const byCreated = (key: string, label: string) =>
	({
		key,
		label,
		dir: "desc",
		words: NEWEST,
		compare: (a: Timestamps, b: Timestamps) => a._creationTime - b._creationTime
	}) satisfies Sort<Timestamps>;

const byDownloads = {
	key: "downloads",
	label: "Downloads",
	dir: "desc",
	words: MOST,
	compare: (a: Doc<"skins">, b: Doc<"skins">) => a.download_count - b.download_count
} satisfies Sort<Doc<"skins">>;

const byViews = {
	key: "views",
	label: "Views",
	dir: "desc",
	words: MOST,
	compare: (a: { views?: number }, b: { views?: number }) => (a.views ?? 0) - (b.views ?? 0)
} satisfies Sort<{ views?: number }>;

const bySkins = {
	key: "skins",
	label: "Skins",
	dir: "desc",
	words: MOST,
	compare: (a: { skin_count: number }, b: { skin_count: number }) => a.skin_count - b.skin_count
} satisfies Sort<{ skin_count: number }>;

const byPlayers = {
	key: "players",
	label: "Players",
	dir: "desc",
	words: MOST,
	compare: (a: { players?: readonly unknown[] }, b: { players?: readonly unknown[] }) =>
		(a.players?.length ?? 0) - (b.players?.length ?? 0)
} satisfies Sort<{ players?: readonly unknown[] }>;

const byCustom = {
	key: "custom",
	label: "Custom",
	dir: "asc",
	words: { asc: "first to last", desc: "last to first" },
	compare: (a: PlayerSkin, b: PlayerSkin) => a.order - b.order
} satisfies Sort<PlayerSkin>;

const updatedField = {
	key: "updated",
	kind: "date",
	get: updatedAt,
	description: "When it last changed",
	example: "updated:after(2026-10)"
} satisfies Field<Timestamps>;

const createdField = (key: string, description: string, example: string) =>
	({
		key,
		kind: "date",
		get: (d: Timestamps) => d._creationTime,
		description,
		example
	}) satisfies Field<Timestamps>;

const tagField = {
	key: "tag",
	kind: "text",
	get: (d: { tags?: string[] }) => d.tags,
	description: "Has this tag",
	example: "tag:anime"
} satisfies Field<{ tags?: string[] }>;

// `in_game` reads as `in-game` in a query.
const SETUP_KINDS = CARD_IDS.map((id) => ({
	value: id.replace("_", "-"),
	label: `Filled the ${id.replace("_", "-")} card`,
	test: (p: Doc<"players">) => presentCards(p.setup).has(id)
}));

// Players use a tablet or a mouse, rarely both, so either one completes the setup.
const FULL_SETUP = {
	value: "full",
	label: "Filled every card (tablet or mouse)",
	test: (p: Doc<"players">) => {
		const cards = presentCards(p.setup);
		const rest = CARD_IDS.filter((id) => id !== "tablet" && id !== "mouse");
		return rest.every((id) => cards.has(id)) && (cards.has("tablet") || cards.has("mouse"));
	}
};

const LINK_KINDS = (Object.keys(LINK_ICONS) as LinkType[]).map((type) => ({
	value: type,
	label: type === "custom" ? "Links to another site" : `Links to ${type}`,
	test: (p: Doc<"players">) => p.links?.some((l) => l.type === type) ?? false
}));

const playerHas = {
	key: "has",
	kind: "has",
	things: [
		{
			value: "setup",
			label: "Filled any setup card · add :mouse, :full…",
			test: (p) => hasSetup(p.setup),
			kinds: [...SETUP_KINDS, FULL_SETUP]
		},
		{
			value: "links",
			label: "Has any link · add :twitch, :youtube…",
			test: (p) => (p.links?.length ?? 0) > 0,
			kinds: LINK_KINDS
		},
		{ value: "bio", label: "Wrote a bio", test: (p) => Boolean(p.bio?.trim()) }
	],
	description: "Has a setup, links or a bio",
	example: "has:setup:mouse"
} satisfies Field<Doc<"players">>;

/** Only where each skin comes with its players (`/skins`, dashboard skins). */
export const SKIN_HAS = {
	key: "has",
	kind: "has",
	things: [
		{
			value: "players",
			label: "Used by at least one player · add (3) for at least 3",
			test: (s) => (s.players?.length ?? 0) > 0,
			count: (s) => s.players?.length ?? 0
		}
	],
	description: "Used by players",
	example: "has:players(3)"
} satisfies Field<{ players?: readonly unknown[] }>;

const badgeField = {
	key: "badge",
	kind: "enum",
	// `bug_hunter` reads as `bug-hunter` in a query.
	values: BADGE_IDS.map((id) => ({
		value: id.replace("_", "-"),
		label: BADGES[id].label,
		test: (p: Doc<"players">) => p.badges?.some((b) => b.id === id) ?? false
	})),
	description: "Has this badge",
	example: "badge:bug-hunter"
} satisfies Field<Doc<"players">>;

// --- Configs ---
export const PLAYER_LIST: ListConfig<Doc<"players">> = {
	keys: ["name", "osu_id", "previous_usernames", "tags"],
	fields: [
		createdField("added", "When the player joined the hub", "added:2026"),
		updatedField,
		tagField,
		playerHas,
		badgeField
	],
	sorts: [byName, byCreated("added", "Added"), byUpdated, byViews],
	defaultSort: "name",
	href: (p) => playerPath(p.osu_id),
	caption: (p, text) => {
		// A player found by an old username shows that name, so the match makes sense.
		// Same fuzzy matching as the search: the old name is shown only when it beats the current one.
		const needle = text.trim();
		if (!needle || !p.previous_usernames?.length) return undefined;
		const best = new Fuse([p.name, ...p.previous_usernames], { threshold: 0.4 }).search(needle)[0];
		return best && best.refIndex > 0 ? `aka ${best.item}` : undefined;
	}
};

export const SKIN_LIST: ListConfig<Doc<"skins">> = {
	keys: ["name", "tags", "author"],
	fields: [
		createdField("uploaded", "When the skin was added", "uploaded:after(2025)"),
		updatedField,
		{
			key: "downloads",
			kind: "number",
			get: (s) => s.download_count,
			description: "How many times it was downloaded",
			example: "downloads:over(100)"
		},
		tagField,
		{
			key: "author",
			kind: "text",
			get: (s) => s.author,
			description: "Who made the skin",
			example: "author:cosuichi"
		}
	],
	sorts: [byCreated("uploaded", "Uploaded"), byName, byUpdated, byDownloads],
	defaultSort: "uploaded",
	href: (s) => resolve("/(public)/skins/[skinId]", { skinId: s._id }),
	caption: (s) => {
		const downloads = `${s.download_count.toLocaleString("en-US")} downloads`;
		return s.author ? `by ${s.author} · ${downloads}` : downloads;
	}
};

/** `/skins`: its skins carry their players, so `has:players` and `sort:players` work there. */
export const PUBLIC_SKIN_LIST: ListConfig<Doc<"skins"> & { players?: readonly unknown[] }> = {
	...SKIN_LIST,
	fields: [...SKIN_LIST.fields, SKIN_HAS],
	sorts: [...SKIN_LIST.sorts, byPlayers]
};

/** The players page: each player comes with their skin count, so `sort:skins` works there. */
export const PUBLIC_PLAYER_LIST: ListConfig<Doc<"players"> & { skin_count: number }> = {
	...PLAYER_LIST,
	sorts: [...PLAYER_LIST.sorts, bySkins]
};

export const PLAYER_SKIN_LIST: ListConfig<PlayerSkin> = {
	...SKIN_LIST,
	sorts: [byCustom, ...SKIN_LIST.sorts],
	defaultSort: "custom"
};

export const DEVICE_LIST: ListConfig<Device> = {
	keys: ["name", "otd_path"],
	fields: [
		{
			key: "type",
			kind: "enum",
			values: DEVICE_TYPES.map((type) => ({
				value: type,
				label: DEVICE_LABELS[type].many,
				test: (d: Device) => d.type === type
			})),
			description: "Kind of device",
			example: "type:tablet"
		},
		updatedField
	],
	sorts: [byName, byUpdated],
	defaultSort: "name"
};
