import { describe, expect, it } from "vitest";
import type { Setup } from "$lib/setup/setup";
import type { Id } from "$convex/_generated/dataModel";
import { cardChanged, cardDraftFrom, cardPatch, clearCard } from "./card-draft";
import { pickDevice } from "./tablet-draft";

const setup: Setup = {
	keyboard: { model: "Wooting 60HE", rapid_trigger: "enabled", rt_press: 0.2, rt_release: 0.3 },
	mouse: { model: "G Pro", dpi: 800, polling_hz: 1000 },
	in_game: { sensitivity: 1, raw_input: true },
	pc: { cpu: "7800X3D", storage: [{ kind: "nvme", name: "990 Pro" }] }
};

describe("card draft", () => {
	it("keyboard keeps press and release while RT is off", () => {
		const d = cardDraftFrom("keyboard", setup);
		d.rt = "disabled";
		expect(cardPatch("keyboard", d).keyboard).toMatchObject({
			rapid_trigger: "disabled",
			rt_press: 0.2,
			rt_release: 0.3
		});
	});

	it("an unchecked split clears the release", () => {
		const d = cardDraftFrom("keyboard", setup);
		expect(d.splitRelease).toBe(true);
		d.splitRelease = false;
		expect(cardPatch("keyboard", d).keyboard).not.toHaveProperty("rt_release");
	});

	it("keyboard saves filled key slots and drops keybinds when both are empty", () => {
		const d = cardDraftFrom("keyboard", setup);
		expect(d.osuKeys).toEqual([null, null]);
		const before = cardDraftFrom("keyboard", setup);
		d.osuKeys[1] = { kind: "mouse", label: "Mouse 2" };
		expect(cardChanged(before, d)).toBe(true);
		expect(cardPatch("keyboard", d).keyboard?.keybinds).toEqual({
			osu: [{ kind: "mouse", label: "Mouse 2" }]
		});
		d.osuKeys[1] = null;
		expect(cardChanged(before, d)).toBe(false);
		expect(cardPatch("keyboard", d).keyboard).not.toHaveProperty("keybinds");
	});

	it('raw input "" is omitted, "on"/"off" are booleans', () => {
		const d = cardDraftFrom("in_game", setup);
		expect(d.rawInput).toBe("on");
		d.rawInput = "off";
		expect(cardPatch("in_game", d).in_game?.raw_input).toBe(false);
		d.rawInput = "";
		expect(cardPatch("in_game", d).in_game).not.toHaveProperty("raw_input");
	});

	it("empty values are dropped and an empty card is null", () => {
		const d = cardDraftFrom("mouse", setup);
		d.card.polling_hz = null;
		expect(cardPatch("mouse", d)).toEqual({ mouse: { model: "G Pro", dpi: 800 } });
		d.card.model = "";
		d.card.dpi = null;
		expect(cardPatch("mouse", d)).toEqual({ mouse: null });
	});

	it("storage drives with empty names are dropped", () => {
		const d = cardDraftFrom("pc", setup);
		d.card.storage?.push({ kind: "hdd", name: "  " });
		expect(cardPatch("pc", d).pc?.storage).toEqual([{ kind: "nvme", name: "990 Pro" }]);
	});

	it("clearCard then cardPatch sends null", () => {
		const d = cardDraftFrom("pc", setup);
		clearCard(d);
		expect(cardPatch("pc", d)).toEqual({ pc: null });
	});

	it("only the PC card carries storage", () => {
		expect(cardPatch("mouse", cardDraftFrom("mouse", setup)).mouse).not.toHaveProperty("storage");
	});

	it("cardChanged ignores nulls and sees real edits", () => {
		const a = cardDraftFrom("mouse", setup);
		const b = cardDraftFrom("mouse", setup);
		b.card.polling_hz = 1000;
		b.card.size_in = null;
		expect(cardChanged(a, b)).toBe(false);
		b.card.dpi = 1600;
		expect(cardChanged(a, b)).toBe(true);
	});

	it("a linkable card links a catalog device like the tablet", () => {
		const a = cardDraftFrom("mouse", setup, null);
		const b = cardDraftFrom("mouse", setup, null);
		pickDevice(b, { _id: "m1" as Id<"devices">, name: "Logitech G Pro X Superlight" });
		expect(cardPatch("mouse", b).mouse).toMatchObject({
			model: "Logitech G Pro X Superlight",
			device_id: "m1"
		});
		expect(cardChanged(a, b)).toBe(true);
	});
});
