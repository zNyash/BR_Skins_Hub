import { describe, expect, it } from "vitest";
import { capLabel, keybindsFromSlots, keyKeybind, mouseKeybind, osuSlots } from "./keybinds";

describe("keyKeybind", () => {
	it("capitalizes letters and names space", () => {
		expect(keyKeybind({ key: "z", location: 0 })).toEqual({ kind: "key", label: "Z" });
		expect(keyKeybind({ key: " ", location: 0 }).label).toBe("Space");
	});

	it("adds the side to modifiers", () => {
		expect(keyKeybind({ key: "Shift", location: 1 }).label).toBe("LShift");
		expect(keyKeybind({ key: "Control", location: 2 }).label).toBe("RCtrl");
	});

	it("keeps other named keys", () => {
		expect(keyKeybind({ key: "Enter", location: 0 }).label).toBe("Enter");
		expect(keyKeybind({ key: "ArrowLeft", location: 0 }).label).toBe("Left");
	});
});

describe("mouseKeybind", () => {
	it("uses osu!'s numbering: left 1, right 2, middle 3", () => {
		expect(mouseKeybind(0).label).toBe("Mouse 1");
		expect(mouseKeybind(2).label).toBe("Mouse 2");
		expect(mouseKeybind(1).label).toBe("Mouse 3");
		expect(mouseKeybind(3).label).toBe("Mouse 4");
	});
});

describe("capLabel", () => {
	it("shortens mouse buttons only", () => {
		expect(capLabel({ kind: "mouse", label: "Mouse 2" })).toBe("M2");
		expect(capLabel({ kind: "text", label: "Mouse 2 lol" })).toBe("Mouse 2 lol");
	});
});

describe("slots", () => {
	it("pads saved keys to two slots", () => {
		expect(osuSlots(undefined)).toEqual([null, null]);
		expect(osuSlots([{ kind: "key", label: "Z" }])).toEqual([{ kind: "key", label: "Z" }, null]);
	});

	it("saves only filled slots, and nothing when all are empty", () => {
		expect(keybindsFromSlots([null, null])).toBeNull();
		expect(keybindsFromSlots([null, { kind: "key", label: "X" }])).toEqual({
			osu: [{ kind: "key", label: "X" }]
		});
	});
});
