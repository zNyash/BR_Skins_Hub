import { describe, expect, it } from "vitest";
import { keybindsFromSlots, mouseKeybind } from "./keybinds";

describe("mouseKeybind", () => {
	it("uses osu!'s numbering: left 1, right 2, middle 3", () => {
		expect(mouseKeybind(0).label).toBe("Mouse 1");
		expect(mouseKeybind(2).label).toBe("Mouse 2");
		expect(mouseKeybind(1).label).toBe("Mouse 3");
		expect(mouseKeybind(3).label).toBe("Mouse 4");
	});
});

describe("slots", () => {
	it("saves only filled slots, and nothing when all are empty", () => {
		expect(keybindsFromSlots([null, null])).toBeNull();
		expect(keybindsFromSlots([null, { kind: "key", label: "X" }])).toEqual({
			osu: [{ kind: "key", label: "X" }]
		});
	});
});
