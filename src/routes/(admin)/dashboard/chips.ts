import { DEVICE_TYPES, type DeviceType } from "$convex/validators";
import { DEVICE_LABELS } from "$lib/setup/devices";
import { applyQuery } from "$lib/search/apply";
import { parseQuery } from "$lib/search/parse";
import type { ListConfig } from "$lib/search/types";
import type { TKey } from "$lib/i18n/dict";

/** A filter chip over a dashboard list: clicking it toggles `token` in the search. */
export type Chip = {
	id: string;
	/** A dictionary key. */
	label: TKey;
	token: string;
	/** Tokens this chip replaces when turned on (its rivals in the same group). */
	exclusive?: readonly string[];
};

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
