import { normalizeModel } from "$convex/lib/deviceMatch";
import { nameKey, type DeviceColor } from "$convex/lib/devices";
import { LINKABLE_CARDS, type LinkableCard } from "$convex/lib/setupLinks";
import type { Id } from "$convex/_generated/dataModel";
import type { Setup } from "$convex/lib/setup";
import type { TKey } from "$lib/i18n/dict";
import { english, type Translate } from "$lib/i18n/english";

export type CardId = "keyboard" | "tablet" | "mouse" | "monitor" | "in_game" | "pc";

/** `title` and `add` (the editor's "Add …" prompt) are dictionary keys. */
export const CARD_INFO: Record<CardId, { title: TKey; add: TKey; icon: string }> = {
	keyboard: { title: "profile.card.keyboard", add: "profile.add.keyboard", icon: "keyboard" },
	tablet: { title: "profile.card.tablet", add: "profile.add.tablet", icon: "tablet" },
	mouse: { title: "profile.card.mouse", add: "profile.add.mouse", icon: "mouse" },
	monitor: { title: "profile.card.monitor", add: "profile.add.monitor", icon: "monitor" },
	in_game: { title: "profile.card.in_game", add: "profile.add.in_game", icon: "gamepad-2" },
	pc: { title: "profile.card.pc", add: "profile.add.pc", icon: "cpu" }
};
export type Shape = "full" | "half" | "tall";
type MainInput = "tablet" | "mouse";

type KeyboardDraft = {
	[K in keyof NonNullable<Setup["keyboard"]>]?: NonNullable<Setup["keyboard"]>[K] | null;
};

export type LinkedDevice = {
	_id: Id<"devices">;
	name: string;
	image_url?: string;
	full_w?: number;
	full_h?: number;
	colors?: DeviceColor[];
	added_at: number;
	updated_at?: number;
};
export type LinkedDevices = Partial<Record<LinkableCard, LinkedDevice>>;

export type { Setup };

export const CARD_IDS: readonly CardId[] = [
	"keyboard",
	"tablet",
	"mouse",
	"monitor",
	"in_game",
	"pc"
];

export const STORAGE_LABELS = { nvme: "NVMe SSD", sata_ssd: "SATA SSD", hdd: "HDD" } as const;

/** The cards with data. Empty cards are never stored, so a key being there means it has data. */
export function presentCards(setup?: Setup | null): Set<CardId> {
	return new Set(CARD_IDS.filter((id) => setup?.[id]));
}

export function hasSetup(setup?: Setup | null): boolean {
	return presentCards(setup).size > 0;
}

/**
 * Each card's shape in the two-column grid, so any combination fills the space without gaps:
 * keyboard on top; layout K when tablet, mouse and monitor are all there; otherwise a wide tablet,
 * mouse and monitor paired side by side, in-game joining a lone one; anything alone full width.
 */
export function setupLayout(present: ReadonlySet<CardId>): { id: CardId; shape: Shape }[] {
	const layout: { id: CardId; shape: Shape }[] = [];
	if (present.has("keyboard")) layout.push({ id: "keyboard", shape: "full" });

	if (present.has("tablet") && present.has("mouse") && present.has("monitor")) {
		layout.push(
			{ id: "tablet", shape: "tall" },
			{ id: "mouse", shape: "half" },
			{ id: "monitor", shape: "half" }
		);
		if (present.has("in_game")) layout.push({ id: "in_game", shape: "full" });
	} else {
		if (present.has("tablet")) layout.push({ id: "tablet", shape: "full" });
		const halves = (["mouse", "monitor"] as const).filter((id) => present.has(id)) as CardId[];
		const gameJoins = halves.length === 1 && present.has("in_game");
		if (gameJoins) halves.push("in_game");
		const shape: Shape = halves.length === 2 ? "half" : "full";
		for (const id of halves) layout.push({ id, shape });
		if (present.has("in_game") && !gameJoins) layout.push({ id: "in_game", shape: "full" });
	}

	if (present.has("pc")) layout.push({ id: "pc", shape: "full" });
	return layout;
}

export type SetupRow = {
	key: CardId;
	kind: "full" | "pair" | "split";
	items: { id: CardId; shape: Shape }[];
};

/**
 * The layout as rows, so a card that grows (an editor) only pushes what's below it: a full card
 * alone, two halves side by side, or the tall card beside the stack of halves after it.
 */
export function setupRows(layout: readonly { id: CardId; shape: Shape }[]): SetupRow[] {
	const rows: SetupRow[] = [];
	for (let i = 0; i < layout.length; i++) {
		const card = layout[i];
		if (card.shape === "tall") {
			const items = [card];
			while (layout[i + 1]?.shape === "half") items.push(layout[++i]);
			rows.push({ key: card.id, kind: "split", items });
		} else if (card.shape === "half" && layout[i + 1]?.shape === "half") {
			rows.push({ key: card.id, kind: "pair", items: [card, layout[++i]] });
		} else {
			rows.push({ key: card.id, kind: "full", items: [card] });
		}
	}
	return rows;
}

const clamp = (n: number, min: number, max: number) => Math.min(Math.max(n, min), max);

/**
 * Where the active area sits on the tablet, in % of the full area, for the diagram. Null until both
 * sizes are known. No centre = centred. Kept inside the tablet even when the numbers don't fit.
 */
export function tabletDiagram(
	tablet: Setup["tablet"]
): { left: number; top: number; width: number; height: number } | null {
	const { area_w, area_h, full_w, full_h } = tablet ?? {};
	if (!area_w || !area_h || !full_w || !full_h) return null;

	const width = Math.min((area_w / full_w) * 100, 100);
	const height = Math.min((area_h / full_h) * 100, 100);
	const cx = ((tablet?.center_x ?? full_w / 2) / full_w) * 100;
	const cy = ((tablet?.center_y ?? full_h / 2) / full_h) * 100;
	return {
		left: clamp(cx - width / 2, 0, 100 - width),
		top: clamp(cy - height / 2, 0, 100 - height),
		width,
		height
	};
}

export type Client = "lazer" | "stable";
export const CLIENT_LABELS: Record<Client, string> = { lazer: "osu! lazer", stable: "osu! stable" };

/** The frame limiter settings each client offers, as its options menu names them. */
export const FRAME_LIMITERS: Record<Client, readonly string[]> = {
	stable: ["VSync", "Power saving", "Optimal", "Unlimited"],
	lazer: ["VSync", "2x refresh rate", "4x refresh rate", "8x refresh rate", "Basically unlimited"]
};

/**
 * The frame limiter to keep when the client changes: kept if the new client has it, else cleared,
 * so a stable setting never shows under lazer. No client: any text stays.
 */
export function limiterForClient(client: Client | null | undefined, limiter?: string | null) {
	if (!client || !limiter) return limiter ?? null;
	return FRAME_LIMITERS[client].includes(limiter) ? limiter : null;
}

/** Split only when press and release are both set; a lone release is shown as the one value. */
export function rtMode(keyboard: Setup["keyboard"]): "none" | "single" | "split" {
	if (keyboard?.rapid_trigger !== "enabled") return "none";
	return keyboard.rt_press !== undefined && keyboard.rt_release !== undefined ? "split" : "single";
}

/** The rapid trigger value in "single" mode: the press, or the release when it's the only one. */
export function rtSingle(keyboard: Setup["keyboard"]): number | undefined {
	return keyboard?.rt_press ?? keyboard?.rt_release;
}

/** The diagram's caption. A missing centre value is centred on that axis, so it's named as such. */
export function centreCaption(
	tablet: NonNullable<Setup["tablet"]>,
	t: Translate = english
): string {
	const size = { w: tablet.full_w ?? "", h: tablet.full_h ?? "" };
	const { center_x: x, center_y: y } = tablet;
	if (x === undefined && y === undefined) return t("profile.diagram.centred", size);
	const at = (axis: string, value?: number) =>
		value === undefined
			? t("profile.diagram.axis_centred", { axis })
			: t("profile.diagram.axis_at", { axis, value });
	return t("profile.diagram.centre_at", { ...size, x: at("X", x), y: at("Y", y) });
}

/**
 * The main_input change for a card's "This is my main input" toggle. Turning it off only clears
 * main_input when it points at this card, so it never undoes the other card's choice.
 */
export function mainInputPatch(
	current: MainInput | undefined,
	card: MainInput,
	on: boolean
): { main_input?: MainInput | null } {
	if (on) return current === card ? {} : { main_input: card };
	return current === card ? { main_input: null } : {};
}

/**
 * The keyboard card as the dialog saves it. Press and release are kept whatever the RT state, so
 * turning rapid trigger off and on again doesn't lose them; the release is only cleared when the
 * "Different release value" box is unchecked.
 */
export function keyboardBody(
	draft: KeyboardDraft,
	rt: string,
	splitRelease: boolean
): KeyboardDraft {
	return {
		...draft,
		rapid_trigger: (rt || null) as KeyboardDraft["rapid_trigger"],
		rt_release: splitRelease ? draft.rt_release : null
	};
}

/**
 * How many filter chips (from the start) fit on one row. When they don't all fit, the rest collapse
 * into a "+N" chip, which needs room too. `gap` is the space between chips.
 */
export function visibleChips(
	widths: number[],
	available: number,
	moreWidth: number,
	gap: number
): number {
	const total = widths.reduce((sum, w, i) => sum + w + (i ? gap : 0), 0);
	if (total <= available) return widths.length;

	let used = moreWidth;
	let count = 0;
	for (const width of widths) {
		used += width + gap;
		if (used > available) break;
		count++;
	}
	return count;
}

export function diagramRatio(tablet: Setup["tablet"]): number {
	const { full_w, full_h, area_w, area_h } = tablet ?? {};
	if (full_w && full_h) return full_w / full_h;
	if (area_w && area_h) return area_w / area_h;
	return 1;
}

type ColorDevice = { image_url?: string; colors?: DeviceColor[] } | null | undefined;

/** A device whose color players pick from a list: two or more colors. */
export function picksColor(device: ColorDevice): boolean {
	return (device?.colors?.length ?? 0) >= 2;
}

/** The device's color with this name (case and spacing aside), if it lists one. */
export function findColor(device: ColorDevice, color: string | null | undefined) {
	const key = nameKey(color ?? "");
	return (key && device?.colors?.find((c) => nameKey(c.name) === key)) || null;
}

/**
 * The color a card shows. With a list to pick from, only a listed name counts (shown as the
 * catalog spells it); a name it doesn't list is ignored. Otherwise the typed color shows.
 */
export function shownColor(device: ColorDevice, color: string | undefined): string | undefined {
	if (!picksColor(device)) return color;
	return findColor(device, color)?.name;
}

/** The card's photo: the picked color's when it has one, else the device's own. */
export function deviceImage(device: ColorDevice, color: string | undefined): string | undefined {
	return findColor(device, color)?.image_url ?? device?.image_url;
}

export function displaySetup(setup: Setup, devices: LinkedDevices): Setup {
	const shown: Setup = { ...setup };
	for (const card of LINKABLE_CARDS) {
		const device = devices[card];
		if (!device || !shown[card]) continue;
		const next: Record<string, unknown> = { ...shown[card], model: device.name };
		if (card === "mouse" || card === "keyboard") {
			const color = shownColor(device, shown[card].color);
			if (color) next.color = color;
			else delete next.color;
		}
		if (card === "tablet" && device.full_w !== undefined && device.full_h !== undefined) {
			Object.assign(next, { full_w: device.full_w, full_h: device.full_h });
		}
		Object.assign(shown, { [card]: next });
	}
	return shown;
}

/** The dates to show for a device. A save within a minute of adding it isn't an update. */
export function deviceDates(device: Pick<LinkedDevice, "added_at" | "updated_at">): {
	added: number;
	updated?: number;
} {
	const { added_at, updated_at } = device;
	if (updated_at !== undefined && updated_at - added_at > 60_000) {
		return { added: added_at, updated: updated_at };
	}
	return { added: added_at };
}

export function linkedDevices(setup: Setup | undefined, all: LinkedDevice[]): LinkedDevices {
	const found: LinkedDevices = {};
	for (const card of LINKABLE_CARDS) {
		const id = setup?.[card]?.device_id;
		const device = id && all.find((d) => d._id === id);
		if (device) found[card] = device;
	}
	return found;
}

/**
 * The catalog tablet an OpenTabletDriver import names. The catalog is seeded from OpenTabletDriver's
 * own configs, so the file's tablet name is the device's name: only a whole-name match counts (case
 * and punctuation aside), and two devices with that name are left for the player to pick.
 */
export function importedTabletDevice<D extends { name: string }>(
	tablet: string,
	devices: readonly D[]
): D | null {
	const key = normalizeModel(tablet);
	const hits = devices.filter((d) => normalizeModel(d.name) === key);
	return key && hits.length === 1 ? hits[0] : null;
}

/**
 * The tablet card's name change when an OpenTabletDriver settings.json is imported. The file comes
 * from the tablet's own driver, so a different name wins and the link is cleared (saving then
 * auto-links it); the same name (the linked device's, else the typed one) changes nothing.
 */
export function importedTablet(
	card: { model?: string | null; device_id?: string | null; link?: string | null },
	linkedName: string | undefined,
	tablet: string
): { model: string; device_id?: undefined; link?: undefined } | null {
	if (normalizeModel(linkedName ?? card.model ?? "") === normalizeModel(tablet)) return null;
	return { model: tablet, device_id: undefined, link: undefined };
}
