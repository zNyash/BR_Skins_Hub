import { resolve as resolvePath } from "$app/paths";
import Fuse from "fuse.js";
import type { Doc } from "$convex/_generated/dataModel";
import { DEVICE_TYPES } from "$convex/validators";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { osuAvatar } from "$lib/osu";
import { apply } from "$lib/search/apply";
import { resolve } from "$lib/search/parse";
import type { Field, ListConfig, Sort } from "$lib/search/types";
import type { Device, PlayerSkin } from "$lib/types";

export type ListQuery<T, C = void> = ReturnType<typeof useListQuery<T, C>>;

// --- Hook ---

/** The visible results of a list for a query text (`key:value` filters, `sort:`, fuzzy free text). */
export function useListQuery<T, C = void>(
	list: () => readonly T[],
	config: ListConfig<T, C>,
	query: { value: string },
	ctx?: () => C
) {
	const resolved = $derived(resolve(query.value, config));
	const results = $derived(apply(list(), resolved, config, ctx?.() as C));

	return {
		get results() {
			return results;
		},
		get resolved() {
			return resolved;
		},
		/** The whole list and the filter context, for the toolbar's suggestions. */
		get items() {
			return list();
		},
		get ctx() {
			return ctx?.() as C;
		},
		/** The config's caption for an item under the current free text (e.g. a matched old username). */
		caption: (item: T) => config.caption?.(item, resolved.text),
		config,
		query
	};
}

// --- Shared fields and sorts ---

type Timestamps = { _creationTime: number; updated_at?: number };
// Older documents have no updated_at yet, so fall back to when they were created.
const updatedAt = (d: Timestamps) => d.updated_at ?? d._creationTime;

const NEWEST = { asc: "oldest first", desc: "newest first" };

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

/** When it was added to the site (`added` for players, `uploaded` for skins). */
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
	words: { asc: "fewest first", desc: "most first" },
	compare: (a: Doc<"skins">, b: Doc<"skins">) => a.download_count - b.download_count
} satisfies Sort<Doc<"skins">>;

/** The player's own order (the server sends each skin's place). */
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
	get: updatedAt
} satisfies Field<Timestamps>;

const createdField = (key: string) =>
	({ key, kind: "date", get: (d: Timestamps) => d._creationTime }) satisfies Field<Timestamps>;

const tagField = {
	key: "tag",
	kind: "text",
	get: (d: { tags?: string[] }) => d.tags
} satisfies Field<{ tags?: string[] }>;

// --- Configs ---

export const PLAYER_LIST: ListConfig<Doc<"players">> = {
	keys: ["name", "osu_id", "previous_usernames", "tags"],
	fields: [createdField("added"), updatedField, tagField],
	sorts: [byName, byCreated("added", "Added"), byUpdated],
	defaultSort: "name",
	href: (p) => resolvePath("/(public)/player/[osuId]", { osuId: String(p.osu_id) }),
	label: (p) => p.name,
	image: (p) => ({ src: osuAvatar(p.osu_id), shape: "avatar" }),
	caption: (p, text) => {
		// A player found by an old username shows that name, so the match makes sense.
		// Same fuzzy matching as the search: the old name is shown only when it beats the current one.
		const needle = text.trim();
		if (!needle || !p.previous_usernames?.length) return undefined;
		const best = new Fuse([p.name, ...p.previous_usernames], { threshold: 0.4 }).search(needle)[0];
		return best && best.refIndex > 0 ? `aka ${best.item}` : undefined;
	},
	itemsHeading: "Players"
};

export const SKIN_LIST: ListConfig<Doc<"skins">> = {
	keys: ["name", "tags"],
	fields: [
		createdField("uploaded"),
		updatedField,
		{ key: "downloads", kind: "number", get: (s) => s.download_count },
		tagField,
		{ key: "author", kind: "text", get: (s) => s.author }
	],
	sorts: [byCreated("uploaded", "Uploaded"), byName, byUpdated, byDownloads],
	defaultSort: "uploaded",
	href: (s) => resolvePath("/(public)/skins/[skinId]", { skinId: s._id }),
	label: (s) => s.name,
	image: (s) => ({ src: s.preview_images[0], shape: "thumb" }),
	caption: (s) => {
		const downloads = `${s.download_count.toLocaleString("en-US")} downloads`;
		return s.author ? `by ${s.author} · ${downloads}` : downloads;
	},
	itemsHeading: "Skins"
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
			// The same choices as the dashboard's DEVICE_FILTERS chips.
			values: DEVICE_TYPES.map((type) => ({
				value: type,
				label: DEVICE_LABELS[type].many,
				test: (d: Device) => d.type === type
			}))
		},
		updatedField
	],
	sorts: [byName, byUpdated],
	defaultSort: "name"
};
