import { tokenize } from "$lib/search/parse";
import type { Setup } from "$lib/setup/setup";

/** What the players list spells out on each row: the setup icons, or one device in words. */
export const SHOW_OPTIONS = ["setup", "keyboard", "tablet", "mouse", "monitor"] as const;
export type Show = (typeof SHOW_OPTIONS)[number];
export type ShowDevice = Exclude<Show, "setup">;

const DEVICES: readonly string[] = SHOW_OPTIONS.slice(1);

export function parseShow(value: unknown): Show {
	return SHOW_OPTIONS.find((option) => option === value) ?? "setup";
}

/** The device's model and the one number players compare it by, e.g. "Wacom CTL-472 · 82×55 mm". */
export function deviceLine(setup: Setup | null | undefined, device: ShowDevice): string | null {
	const card = setup?.[device];
	if (!card) return null;
	let detail: string | undefined;
	if (device === "tablet") {
		const { area_w, area_h } = setup.tablet ?? {};
		if (area_w && area_h) detail = `${Math.round(area_w)}×${Math.round(area_h)} mm`;
	} else if (device === "mouse") {
		if (setup.mouse?.dpi) detail = `${setup.mouse.dpi} dpi`;
	} else if (device === "monitor") {
		if (setup.monitor?.refresh_hz) detail = `${setup.monitor.refresh_hz} Hz`;
	}
	return [card.model?.trim(), detail].filter(Boolean).join(" · ") || null;
}

/** The device a `has:setup:<device>` filter asks for (the last one wins), so the rows show it. */
export function showFromQuery(query: string): ShowDevice | null {
	let found: ShowDevice | null = null;
	for (const token of tokenize(query)) {
		if (token.kind !== "pair" || token.negated || token.key !== "has") continue;
		const [kind, device] = token.segments;
		if (kind === "setup" && device && DEVICES.includes(device)) found = device as ShowDevice;
	}
	return found;
}
