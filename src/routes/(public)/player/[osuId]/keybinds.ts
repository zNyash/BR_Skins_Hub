import type { Infer } from "convex/values";
import type { keybind } from "$convex/validators";

export type Keybind = Infer<typeof keybind>;

export const OSU_KEY_COUNT = 2;

// MouseEvent.button: 0 left, 1 middle, 2 right, 3 back, 4 forward. osu! names left/right M1/M2.
const MOUSE_NAMES = ["Mouse 1", "Mouse 3", "Mouse 2", "Mouse 4", "Mouse 5"];

export function mouseKeybind(button: number): Keybind {
	return { kind: "mouse", label: MOUSE_NAMES[button] ?? `Mouse ${button + 1}` };
}

const NAMED_KEYS: Record<string, string> = {
	" ": "Space",
	Control: "Ctrl",
	Meta: "Win",
	ArrowLeft: "Left",
	ArrowRight: "Right",
	ArrowUp: "Up",
	ArrowDown: "Down",
	Backspace: "Bksp",
	CapsLock: "Caps"
};

/** A key press as players name it: letters in capitals, L/R on modifiers, short names. */
export function keyKeybind(e: Pick<KeyboardEvent, "key" | "location">): Keybind {
	let label = NAMED_KEYS[e.key] ?? (e.key.length === 1 ? e.key.toUpperCase() : e.key);
	if (["Shift", "Ctrl", "Alt", "Win"].includes(label)) {
		const side = e.location === 1 ? "L" : e.location === 2 ? "R" : "";
		label = side + label;
	}
	return { kind: "key", label };
}

/** The keycap text on the card: mouse buttons shorten to osu!'s M1/M2; the rest is the label. */
export function capLabel(k: Keybind): string {
	return k.kind === "mouse" ? k.label.replace(/^Mouse /, "M") : k.label;
}

/** The editor's two fixed slots, filled from the saved keys. */
export function osuSlots(saved: Keybind[] | undefined): (Keybind | null)[] {
	return Array.from({ length: OSU_KEY_COUNT }, (_, i) => saved?.[i] ?? null);
}

/** The keybinds to save from the slots; null when none are set, so nothing is stored. */
export function keybindsFromSlots(slots: (Keybind | null)[]): { osu: Keybind[] } | null {
	const osu = slots.filter((k): k is Keybind => k !== null && k.label.trim() !== "");
	return osu.length ? { osu } : null;
}
