import type { CardId, Setup } from "$lib/setup/setup";

// The setup dialog's form: which fields each card shows, and the draft they edit.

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
	label: string;
	unit?: string;
	number?: boolean;
	whole?: boolean;
	/** Takes both columns; other fields sit in left/right pairs. */
	wide?: boolean;
};

const MODEL: Field = { key: "model", label: "Model", wide: true };
export const FIELDS: Record<Exclude<CardId, "pc">, Field[]> = {
	keyboard: [
		MODEL,
		{ key: "switch", label: "Switch" },
		{ key: "actuation", label: "Actuation point", unit: "mm", number: true }
	],
	tablet: [
		MODEL,
		{ key: "area_w", label: "Area width", unit: "mm", number: true },
		{ key: "area_h", label: "Area height", unit: "mm", number: true },
		{ key: "center_x", label: "Centre X", unit: "mm", number: true },
		{ key: "center_y", label: "Centre Y", unit: "mm", number: true },
		{ key: "full_w", label: "Full area width", unit: "mm", number: true },
		{ key: "full_h", label: "Full area height", unit: "mm", number: true },
		{ key: "rotation", label: "Rotation", unit: "°", number: true }
	],
	mouse: [
		MODEL,
		{ key: "dpi", label: "DPI", number: true, whole: true },
		{ key: "polling_hz", label: "Polling rate", unit: "Hz", number: true, whole: true }
	],
	monitor: [
		MODEL,
		{ key: "refresh_hz", label: "Refresh rate", unit: "Hz", number: true },
		{ key: "size_in", label: "Size", unit: "in", number: true },
		{ key: "res_w", label: "Resolution width", unit: "px", number: true, whole: true },
		{ key: "res_h", label: "Resolution height", unit: "px", number: true, whole: true }
	],
	in_game: [
		{ key: "sensitivity", label: "Sensitivity", unit: "×", number: true },
		{ key: "cursor_size", label: "Cursor size", unit: "×", number: true },
		{ key: "frame_limiter", label: "Frame limiter" },
		{ key: "audio_offset_ms", label: "Audio offset", unit: "ms", number: true, whole: true }
	]
};
export const PC_FIELDS: Field[] = [
	{ key: "cpu", label: "CPU" },
	{ key: "gpu", label: "GPU" },
	{ key: "motherboard", label: "Motherboard" },
	{ key: "ram", label: "RAM" },
	{ key: "cooler", label: "Cooler" }
];
export const RT_OPTIONS = {
	enabled: "Enabled",
	disabled: "Disabled",
	unsupported: "Not supported"
};
export const MAX_DRIVES = 8;

/** A fresh draft of a saved card, with its drives and filters copied so editing leaves the card alone. */
export function draftFromCard(saved: Draft | undefined): Draft {
	const card = saved ?? {};
	return {
		...card,
		storage: card.storage?.map((drive) => ({ ...drive })) ?? [],
		filters: card.filters?.map((filter) => ({ ...filter, settings: [...filter.settings] }))
	};
}
