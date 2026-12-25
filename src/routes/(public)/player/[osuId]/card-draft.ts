import type { SetupPatch } from "$convex/lib/setup";
import type { PickerDevice } from "$lib/setup/device-catalog";
import { keybindsFromSlots, osuSlots, type Keybind } from "$lib/setup/keybinds";
import { keyboardBody, type CardId, type LinkedDevice, type Setup } from "$lib/setup/setup";
import { draftFromCard, type Draft } from "./setup-fields";

export type PlainCard = Exclude<CardId, "tablet">;

/**
 * A card other than the tablet while it's being edited. Rapid trigger and raw input live beside the
 * card as their saved strings and are converted when it's sent. `linked` and `keptModel`
 * are the tablet draft's: keyboard, mouse and monitor link catalog devices the same way.
 */
export type CardDraft = {
	card: Draft;
	linked: LinkedDevice | PickerDevice | null;
	keptModel: string | null;
	rt: string;
	splitRelease: boolean;
	rawInput: "" | "on" | "off";
	/** The keyboard's two osu! key slots; empty ones are null. */
	osuKeys: (Keybind | null)[];
};

export function cardDraftFrom(
	id: PlainCard,
	setup: Setup,
	linked: LinkedDevice | PickerDevice | null = null
): CardDraft {
	const card = draftFromCard(setup[id] as Draft | undefined);
	if (id !== "pc") delete card.storage;
	delete card.filters;
	delete card.keybinds;
	const raw = setup.in_game?.raw_input;
	const saved = setup[id] as { model?: string; link?: string } | undefined;
	return {
		card,
		linked,
		keptModel: saved?.link === "manual" ? (saved.model ?? "") : null,
		rt: setup.keyboard?.rapid_trigger ?? "",
		splitRelease: setup.keyboard?.rt_release !== undefined,
		rawInput: raw === undefined ? "" : raw ? "on" : "off",
		osuKeys: osuSlots(setup.keyboard?.keybinds?.osu)
	};
}

// Rapid trigger and raw input are switches in the editor. Unset reads as off and stays unset until
// the switch is flipped; a saved "unsupported" rapid trigger also reads as off and is kept as is.
export const rtOn = (d: CardDraft) => d.rt === "enabled";
export function setRt(d: CardDraft, on: boolean) {
	d.rt = on ? "enabled" : "disabled";
}
export const rawInputOn = (d: CardDraft) => d.rawInput === "on";
export function setRawInput(d: CardDraft, on: boolean) {
	d.rawInput = on ? "on" : "off";
}

/** Empties the card; saving it then removes the card, and the bar's Reset brings it back. */
export function clearCard(d: CardDraft) {
	d.card = d.card.storage ? { storage: [] } : {};
	d.linked = null;
	d.keptModel = null;
	d.rt = "";
	d.splitRelease = false;
	d.rawInput = "";
	d.osuKeys = osuSlots(undefined);
}

function body(id: PlainCard, d: CardDraft): Draft {
	if (id === "keyboard")
		return {
			...(keyboardBody(d.card, d.rt, d.splitRelease) as Draft),
			keybinds: keybindsFromSlots(d.osuKeys)
		};
	if (id === "in_game")
		return { ...d.card, raw_input: d.rawInput === "" ? null : d.rawInput === "on" };
	return d.card;
}

// Emptied inputs give null or "", which mean "not set": they're left out, and a drive needs a name.
function clean(card: Draft): Draft | null {
	const entries = Object.entries(card)
		.map(([key, value]) =>
			key === "storage" && Array.isArray(value)
				? [key, (value as { name: string }[]).filter((drive) => drive.name.trim() !== "")]
				: [key, value]
		)
		.filter(
			([, v]) => v !== null && v !== undefined && v !== "" && !(Array.isArray(v) && v.length === 0)
		)
		.sort(([a], [b]) => String(a).localeCompare(String(b)));
	return entries.length ? (Object.fromEntries(entries) as Draft) : null;
}

export function cardPatch(id: PlainCard, d: CardDraft): SetupPatch {
	return { [id]: clean(body(id, d)) } as SetupPatch;
}

export function cardChanged(a: CardDraft, b: CardDraft): boolean {
	const key = (d: CardDraft) =>
		JSON.stringify([
			clean(d.card),
			d.linked?._id ?? null,
			d.rt,
			d.splitRelease,
			d.rawInput,
			keybindsFromSlots(d.osuKeys)
		]);
	return key(a) !== key(b);
}
