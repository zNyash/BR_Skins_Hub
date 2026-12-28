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

type Tablet = NonNullable<Setup["tablet"]>;
type Monitor = Setup["monitor"];
type Size = { w: number; h: number };
type Point = { x: number; y: number };

/** The active area in mm, from the tablet's top-left. `x`/`y` are its top-left corner. */
export type AreaBox = {
	x: number;
	y: number;
	w: number;
	h: number;
	cx: number;
	cy: number;
	rotation: number;
};

export type TabletGraph =
	| {
			kind: "full";
			tablet: Size;
			area: AreaBox;
			/** The mm the drawing spans: the tablet, plus any area sticking out of it. */
			bounds: Point & Size;
			over: boolean;
			fullArea: boolean;
	  }
	| { kind: "area-only"; area: AreaBox; bounds: Point & Size }
	| { kind: "none" };

/** How close (mm) an area and the tablet must be to count as the same size. */
const SIZE_TOLERANCE = 0.5;

/** A missing, zero or negative number is no size. */
function positive(n: number | undefined): number | undefined {
	if (n === undefined || n <= 0) return undefined;
	return n;
}

function sizeOf(w: number | undefined, h: number | undefined): Size | null {
	const width = positive(w);
	const height = positive(h);
	if (!width || !height) return null;
	return { w: width, h: height };
}

/** The area's centre on one axis: pulled in so the area sits inside the tablet, if it fits. */
function areaCentre(centre: number, area: number, full: number): number {
	if (area > full) return centre;
	return clamp(centre, area / 2, full - area / 2);
}

/** The upright box a rotated area takes up, in mm. */
function turnedSize(area: Size & { rotation: number }): Size {
	const turn = (area.rotation * Math.PI) / 180;
	const cos = Math.abs(Math.cos(turn));
	const sin = Math.abs(Math.sin(turn));
	return { w: area.w * cos + area.h * sin, h: area.h * cos + area.w * sin };
}

/** The area's size as it looks upright: past an eighth of a turn, its width and height swap. */
function uprightSize(area: Size & { rotation: number }): Size {
	const turn = (area.rotation * Math.PI) / 180;
	if (Math.abs(Math.sin(turn)) > Math.abs(Math.cos(turn))) return { w: area.h, h: area.w };
	return { w: area.w, h: area.h };
}

export function tabletGraph(tablet: Tablet | undefined): TabletGraph {
	const size = sizeOf(tablet?.area_w, tablet?.area_h);
	if (!size) return { kind: "none" };

	const full = sizeOf(tablet?.full_w, tablet?.full_h);
	if (!full) {
		const area = { x: 0, y: 0, ...size, cx: size.w / 2, cy: size.h / 2, rotation: 0 };
		return { kind: "area-only", area, bounds: { x: 0, y: 0, ...size } };
	}

	const rotation = tablet?.rotation ?? 0;
	const upright = uprightSize({ ...size, rotation });
	const cx = areaCentre(tablet?.center_x ?? full.w / 2, upright.w, full.w);
	const cy = areaCentre(tablet?.center_y ?? full.h / 2, upright.h, full.h);
	const area = { x: cx - size.w / 2, y: cy - size.h / 2, ...size, cx, cy, rotation };

	const turned = turnedSize(area);
	const left = Math.min(0, cx - turned.w / 2);
	const top = Math.min(0, cy - turned.h / 2);
	const bounds = {
		x: left,
		y: top,
		w: Math.max(full.w, cx + turned.w / 2) - left,
		h: Math.max(full.h, cy + turned.h / 2) - top
	};
	const over = upright.w > full.w + SIZE_TOLERANCE || upright.h > full.h + SIZE_TOLERANCE;
	const fullArea =
		Math.abs(upright.w - full.w) <= SIZE_TOLERANCE &&
		Math.abs(upright.h - full.h) <= SIZE_TOLERANCE;
	return { kind: "full", tablet: full, area, bounds, over, fullArea };
}

/** The share of the tablet the area covers, in %. */
export function tabletUsedPercent(tablet: Tablet | undefined): number | null {
	const area = sizeOf(tablet?.area_w, tablet?.area_h);
	const full = sizeOf(tablet?.full_w, tablet?.full_h);
	if (!area || !full) return null;
	return ((area.w * area.h) / (full.w * full.h)) * 100;
}

/** Screen pixels the cursor moves per mm of pen; `same` when across and down match. */
export function pixelsPerMm(tablet: Tablet | undefined, monitor: Monitor) {
	const area = sizeOf(tablet?.area_w, tablet?.area_h);
	const screen = sizeOf(monitor?.res_w, monitor?.res_h);
	if (!area || !screen) return null;
	const across = screen.w / area.w;
	const down = screen.h / area.h;
	return { across, down, same: Math.abs(across - down) < 0.05 };
}

/** The area's width-to-height ratio next to the screen's. */
export function shapeVsScreen(tablet: Tablet | undefined, monitor: Monitor) {
	const area = sizeOf(tablet?.area_w, tablet?.area_h);
	const screen = sizeOf(monitor?.res_w, monitor?.res_h);
	if (!area || !screen) return null;
	const areaRatio = area.w / area.h;
	const screenRatio = screen.w / screen.h;
	return { area: areaRatio, screen: screenRatio, same: Math.abs(areaRatio - screenRatio) < 0.02 };
}

/** The drawing's dot spacing in mm: 1 cm, or 2 cm when 1 cm would be under 14 px. */
export function dotStep(pxPerMm: number): 10 | 20 {
	if (10 * pxPerMm >= 14) return 10;
	return 20;
}

/**
 * Where the dot pattern's first tile starts, in mm: one dot lands on the tablet's centre and the
 * rest repeat from there.
 */
export function dotGridOffset(tablet: Size, step: number): Point {
	return { x: tablet.w / 2 - step / 2, y: tablet.h / 2 - step / 2 };
}

export function areaLabelFits(areaPx: Size): boolean {
	return areaPx.w >= 96 && areaPx.h >= 30;
}

/** How far the pointer readout sits from the pointer, in px. */
const READOUT_GAP = 8;

/**
 * Where the pointer readout goes, in px from the tablet's top-left: above and right of the pointer,
 * left of it near the right edge (`alignEnd`: `x` is then its right end), below it near the top.
 */
export function readoutPlacement(pointer: Point, label: Size, box: { w: number }) {
	const alignEnd = pointer.x + READOUT_GAP + label.w > box.w;
	const x = alignEnd ? pointer.x - READOUT_GAP : pointer.x + READOUT_GAP;
	let y = pointer.y - READOUT_GAP - label.h;
	if (y < 0) y = pointer.y + READOUT_GAP;
	return { x, y, alignEnd };
}

/** The area label's distance from the area's edges, in px. */
const AREA_LABEL_INSET = 6;
const AREA_LABEL_HEIGHT = 10;

/**
 * Where the area's size label goes, in px from the drawing's mm origin: inside the area's top-left
 * corner, just below an area too small for it (above or over it where the limits leave no room), or upright at the top of a rotated area. For a
 * rotated area `x` is the label's middle (`centred`).
 */
export function areaLabelSpot(
	area: AreaBox,
	pxPerMm: number,
	{ top: topLimit, bottom: bottomLimit } = { top: -Infinity, bottom: Infinity }
) {
	// A half turn leaves the rectangle looking the same, so its label stays in the corner.
	const centred = area.rotation % 180 !== 0;
	const upright = uprightSize(area);
	if (!areaLabelFits({ w: upright.w * pxPerMm, h: upright.h * pxPerMm })) {
		const x = (centred ? area.cx : area.x) * pxPerMm;
		const halfHeight = turnedSize(area).h / 2;
		const below = (area.cy + halfHeight) * pxPerMm + AREA_LABEL_INSET;
		if (below + AREA_LABEL_HEIGHT > bottomLimit) {
			const above = (area.cy - halfHeight) * pxPerMm - AREA_LABEL_INSET - AREA_LABEL_HEIGHT;
			if (above >= topLimit) return { x, y: above, place: "above" as const, centred };
			// No room on either side: over the middle, clear of the centre mark.
			return { x, y: area.cy * pxPerMm + AREA_LABEL_INSET * 2, place: "middle" as const, centred };
		}
		return { x, y: below, place: "below" as const, centred };
	}
	if (centred) {
		const turn = (area.rotation * Math.PI) / 180;
		const rise = Math.max(area.h * Math.abs(Math.cos(turn)), area.w * Math.abs(Math.sin(turn))) / 2;
		return {
			x: area.cx * pxPerMm,
			y: (area.cy - rise) * pxPerMm + 8,
			place: "top" as const,
			centred
		};
	}
	return {
		x: area.x * pxPerMm + AREA_LABEL_INSET,
		y: area.y * pxPerMm + AREA_LABEL_INSET,
		place: "inside" as const,
		centred
	};
}

/** Keeps mm arithmetic from showing floating point noise in the editor's inputs. */
const roundMm = (n: number) => Math.round(n * 1000) / 1000;

/**
 * OpenTabletDriver's "Flip > Handedness": the area turns half around and moves to the mirrored
 * spot. A missing centre stays centred; without the tablet's size only the rotation changes.
 */
export function flipHandedness(tablet: Tablet): Pick<Tablet, "rotation" | "center_x" | "center_y"> {
	const { full_w, full_h, center_x, center_y } = tablet;
	const flipped: Pick<Tablet, "rotation" | "center_x" | "center_y"> = {
		rotation: ((((tablet.rotation ?? 0) + 180) % 360) + 360) % 360
	};
	const sizeKnown = Boolean(full_w && full_h);
	if (center_x !== undefined) {
		flipped.center_x = sizeKnown ? roundMm(full_w! - center_x) : center_x;
	}
	if (center_y !== undefined) {
		flipped.center_y = sizeKnown ? roundMm(full_h! - center_y) : center_y;
	}
	return flipped;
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
