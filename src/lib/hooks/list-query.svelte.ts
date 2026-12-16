import { resolve } from "$app/paths";
import Fuse from "fuse.js";
import { BADGE_IDS, DEVICE_TYPES } from "$convex/validators";
import { BADGES } from "$lib/badges";
import { t } from "$lib/i18n/t.svelte";
import type { TKey } from "$lib/i18n/dict";
import type { Doc } from "$convex/_generated/dataModel";
import { playerPath } from "$lib/paths";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { CARD_IDS, hasSetup, presentCards } from "$lib/setup/setup";
import { LINK_ICONS, type LinkType } from "$lib/links";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import type { Field, ListConfig, Sort, Text } from "$lib/search/types";
import type { Device, PlayerSkin, Skin } from "$lib/types";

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
		caption: (item: T) => config.caption?.(item, parsed.text, t),
		config,
		query
	};
}
// Older documents have no updated_at yet, so fall back to when they were created.
const updatedAt = (d: Timestamps) => d.updated_at ?? d._creationTime;

const NEWEST = { asc: "public.search.oldest_first", desc: "public.search.newest_first" } as const;
const MOST = { asc: "public.search.fewest_first", desc: "public.search.most_first" } as const;

const byName = {
	key: "name",
	label: "public.sort.name",
	dir: "asc",
	words: { asc: "public.search.a_to_z", desc: "public.search.z_to_a" },
	compare: (a: { name: string }, b: { name: string }) => a.name.localeCompare(b.name)
} satisfies Sort<{ name: string }>;

const byUpdated = {
	key: "updated",
	label: "public.sort.updated",
	dir: "desc",
	words: NEWEST,
	compare: (a: Timestamps, b: Timestamps) => updatedAt(a) - updatedAt(b)
} satisfies Sort<Timestamps>;

const byCreated = (key: string, label: TKey) =>
	({
		key,
		label,
		dir: "desc",
		words: NEWEST,
		compare: (a: Timestamps, b: Timestamps) => a._creationTime - b._creationTime
	}) satisfies Sort<Timestamps>;

const byDownloads = {
	key: "downloads",
	label: "public.sort.downloads",
	dir: "desc",
	words: MOST,
	compare: (a: Skin, b: Skin) => a.download_count - b.download_count
} satisfies Sort<Skin>;

const byViews = {
	key: "views",
	label: "public.sort.views",
	dir: "desc",
	words: MOST,
	compare: (a: { views?: number }, b: { views?: number }) => (a.views ?? 0) - (b.views ?? 0)
} satisfies Sort<{ views?: number }>;

const bySkins = {
	key: "skins",
	label: "public.sort.skins",
	dir: "desc",
	words: MOST,
	compare: (a: { skin_count: number }, b: { skin_count: number }) => a.skin_count - b.skin_count
} satisfies Sort<{ skin_count: number }>;

const byPlayers = {
	key: "players",
	label: "public.sort.players",
	dir: "desc",
	words: MOST,
	compare: (a: { players?: readonly unknown[] }, b: { players?: readonly unknown[] }) =>
		(a.players?.length ?? 0) - (b.players?.length ?? 0)
} satisfies Sort<{ players?: readonly unknown[] }>;

const byCustom = {
	key: "custom",
	label: "public.sort.custom",
	dir: "asc",
	words: { asc: "public.search.first_to_last", desc: "public.search.last_to_first" },
	compare: (a: PlayerSkin, b: PlayerSkin) => a.order - b.order
} satisfies Sort<PlayerSkin>;

const updatedField = {
	key: "updated",
	kind: "date",
	get: updatedAt,
	description: "public.search.field.updated",
	example: "updated:after(2026-10)"
} satisfies Field<Timestamps>;

const createdField = (key: string, description: Text, example: string) =>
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
	description: "public.search.field.tag",
	example: "tag:anime"
} satisfies Field<{ tags?: string[] }>;

// `in_game` reads as `in-game` in a query.
const SETUP_KINDS = CARD_IDS.map((id) => ({
	value: id.replace("_", "-"),
	label: { key: "public.search.has.setup_card" as const, params: { card: id.replace("_", "-") } },
	test: (p: Doc<"players">) => presentCards(p.setup).has(id)
}));

// Players use a tablet or a mouse, rarely both, so either one completes the setup.
const FULL_SETUP = {
	value: "full",
	label: "public.search.has.setup_full" as const,
	test: (p: Doc<"players">) => {
		const cards = presentCards(p.setup);
		const rest = CARD_IDS.filter((id) => id !== "tablet" && id !== "mouse");
		return rest.every((id) => cards.has(id)) && (cards.has("tablet") || cards.has("mouse"));
	}
};

const LINK_KINDS = (Object.keys(LINK_ICONS) as LinkType[]).map((type) => ({
	value: type,
	label:
		type === "custom"
			? ("public.search.has.link_other" as const)
			: { key: "public.search.has.link_to" as const, params: { site: type } },
	test: (p: Doc<"players">) => p.links?.some((l) => l.type === type) ?? false
}));

export const PLAYER_HAS = {
	key: "has",
	kind: "has",
	things: [
		{
			value: "setup",
			label: "public.search.has.setup",
			test: (p) => hasSetup(p.setup),
			kinds: [...SETUP_KINDS, FULL_SETUP]
		},
		{
			value: "links",
			label: "public.search.has.links",
			test: (p) => (p.links?.length ?? 0) > 0,
			kinds: LINK_KINDS
		},
		{ value: "bio", label: "public.search.has.bio", test: (p) => Boolean(p.bio?.trim()) }
	],
	description: "public.search.field.player_has",
	example: "has:setup:mouse"
} satisfies Field<Doc<"players">>;

/** Only where each skin comes with its players (`/skins`, dashboard skins). */
export const SKIN_HAS = {
	key: "has",
	kind: "has",
	things: [
		{
			value: "players",
			label: "public.search.has.players",
			test: (s) => (s.players?.length ?? 0) > 0,
			count: (s) => s.players?.length ?? 0
		}
	],
	description: "public.search.field.skin_has",
	example: "has:players(3)"
} satisfies Field<{ players?: readonly unknown[] }>;

const badgeField = {
	key: "badge",
	kind: "enum",
	// `bug_hunter` reads as `bug-hunter` in a query.
	values: BADGE_IDS.map((id) => ({
		value: id.replace("_", "-"),
		label: BADGES[id].labelKey,
		test: (p: Doc<"players">) => p.badges?.some((b) => b.id === id) ?? false
	})),
	description: "public.search.field.badge",
	example: "badge:bug-hunter"
} satisfies Field<Doc<"players">>;

// --- Configs ---
export const PLAYER_LIST: ListConfig<Doc<"players">> = {
	keys: ["name", "osu_id", "previous_usernames", "tags"],
	fields: [
		createdField("added", "public.search.field.added", "added:2026"),
		updatedField,
		tagField,
		PLAYER_HAS,
		badgeField
	],
	sorts: [byName, byCreated("added", "public.sort.added"), byUpdated, byViews],
	defaultSort: "name",
	href: (p) => playerPath(p.osu_id),
	caption: (p, text, t) => {
		// A player found by an old username shows that name, so the match makes sense.
		// Same fuzzy matching as the search: the old name is shown only when it beats the current one.
		const needle = text.trim();
		if (!needle || !p.previous_usernames?.length) return undefined;
		const best = new Fuse([p.name, ...p.previous_usernames], { threshold: 0.4 }).search(needle)[0];
		return best && best.refIndex > 0 ? t("public.search.aka", { name: best.item }) : undefined;
	}
};

export const SKIN_LIST: ListConfig<Skin> = {
	keys: ["name", "tags", "author"],
	fields: [
		createdField("uploaded", "public.search.field.uploaded", "uploaded:after(2025)"),
		updatedField,
		{
			key: "downloads",
			kind: "number",
			get: (s) => s.download_count,
			description: "public.search.field.downloads",
			example: "downloads:over(100)"
		},
		tagField,
		{
			key: "author",
			kind: "text",
			get: (s) => s.author,
			description: "public.search.field.author",
			example: "author:cosuichi"
		}
	],
	sorts: [byCreated("uploaded", "public.sort.uploaded"), byName, byUpdated, byDownloads],
	defaultSort: "uploaded",
	href: (s) => resolve("/(public)/skins/[skinId]", { skinId: s._id }),
	caption: (s, _text, t) => {
		const downloads = t("public.skin.downloads", { count: s.download_count });
		return s.author ? `${t("public.skin.by", { author: s.author })} · ${downloads}` : downloads;
	}
};

/** `/skins`: its skins carry their players, so `has:players` and `sort:players` work there. */
export const PUBLIC_SKIN_LIST: ListConfig<Skin & { players?: readonly unknown[] }> = {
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
			description: "public.search.field.device_type",
			example: "type:tablet"
		},
		{
			key: "has",
			kind: "has",
			things: [
				{
					value: "image",
					label: "public.search.has.image",
					test: (d: Device) => Boolean(d.image_url)
				}
			],
			description: "public.search.field.device_has",
			example: "has:image"
		},
		updatedField
	],
	sorts: [byName, byUpdated],
	defaultSort: "name"
};
