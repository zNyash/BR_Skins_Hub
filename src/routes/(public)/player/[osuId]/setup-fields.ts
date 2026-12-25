import type { TKey } from "$lib/i18n/dict";
import type { CardId, Setup } from "$lib/setup/setup";

type Cards = Required<Omit<Setup, "main_input">>;
type AllFields = Cards["keyboard"] &
	Cards["tablet"] &
	Cards["mouse"] &
	Cards["monitor"] &
	Cards["in_game"] &
	Cards["pc"];
// Every card's fields in one draft (only `model` is shared, with the same type). Number inputs
// give null when emptied, which the server drops, so a cleared value is removed, not stored as 0.
export type Draft = { [K in keyof AllFields]?: AllFields[K] | null };
export type Field = {
	key: keyof Draft;
	/** A dictionary key. */
	label: TKey;
	unit?: string;
	number?: boolean;
	whole?: boolean;
	wide?: boolean;
	/** A width × height pair on one row: `key` is the first, `pair.key` the second. */
	pair?: { key: keyof Draft; labels: [TKey, TKey] };
};

const MODEL: Field = { key: "model", label: "profile.field.model", wide: true };
/** A select of the linked device's colors when it has two or more, else free text. */
const COLOR: Field = { key: "color", label: "profile.field.color" };
export const FIELDS: Record<Exclude<CardId, "pc">, Field[]> = {
	keyboard: [
		MODEL,
		COLOR,
		{ key: "switch", label: "public.setup.switch" },
		{ key: "actuation", label: "public.setup.actuation", unit: "mm", number: true }
	],
	tablet: [
		MODEL,
		{ key: "area_w", label: "profile.field.area_w", unit: "mm", number: true },
		{ key: "area_h", label: "profile.field.area_h", unit: "mm", number: true },
		{ key: "center_x", label: "profile.field.center_x", unit: "mm", number: true },
		{ key: "center_y", label: "profile.field.center_y", unit: "mm", number: true },
		{ key: "full_w", label: "profile.field.full_w", unit: "mm", number: true },
		{ key: "full_h", label: "profile.field.full_h", unit: "mm", number: true },
		{ key: "rotation", label: "public.setup.rotation", unit: "°", number: true }
	],
	mouse: [
		MODEL,
		COLOR,
		{ key: "dpi", label: "public.setup.dpi", number: true, whole: true },
		{ key: "polling_hz", label: "public.setup.polling_rate", unit: "Hz", number: true, whole: true }
	],
	monitor: [
		MODEL,
		{ key: "refresh_hz", label: "public.setup.refresh_rate", unit: "Hz", number: true },
		{ key: "size_in", label: "public.setup.size", unit: "in", number: true },
		{
			key: "res_w",
			label: "public.setup.resolution",
			unit: "px",
			number: true,
			whole: true,
			wide: true,
			pair: { key: "res_h", labels: ["profile.field.res_w", "profile.field.res_h"] }
		}
	],
	in_game: [
		{ key: "sensitivity", label: "public.setup.sensitivity", unit: "×", number: true },
		{ key: "cursor_size", label: "public.setup.cursor_size", unit: "×", number: true },
		{ key: "frame_limiter", label: "public.setup.frame_limiter" },
		{
			key: "audio_offset_ms",
			label: "public.setup.audio_offset",
			unit: "ms",
			number: true,
			whole: true
		}
	]
};
export const PC_FIELDS: Field[] = [
	{ key: "os", label: "public.setup.os", wide: true },
	{ key: "cpu", label: "public.setup.cpu" },
	{ key: "gpu", label: "public.setup.gpu" },
	{ key: "motherboard", label: "public.setup.motherboard" },
	{ key: "ram", label: "public.setup.ram" },
	{ key: "cooler", label: "public.setup.cooler" }
];
export const MAX_DRIVES = 8;

export function draftFromCard(saved: Draft | undefined): Draft {
	const card = saved ?? {};
	return {
		...card,
		storage: card.storage?.map((drive) => ({ ...drive })) ?? [],
		filters: card.filters?.map((filter) => ({ ...filter, settings: [...filter.settings] }))
	};
}
