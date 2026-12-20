import { describe, expect, it } from "vitest";
import { siteDefaultPlayerTheme } from "./default-theme";
import { LAYER_NAMES, type Color } from "./model";
import {
	colorOf,
	isByHand,
	nameOf,
	pathOfPalette,
	setLayersByHand,
	withColor,
	withMatchAccent
} from "./paths";
import { resolvePalette } from "./resolve";

const theme = siteDefaultPlayerTheme();
const red: Color = { l: 60, c: 0.2, h: 25, follow: false };

describe("color paths", () => {
	it("sets a layer by hand", () => {
		const next = withColor(theme, "layer:layer-3", red);
		expect(next.layers.overrides["layer-3"]).toEqual(red);
		expect(colorOf(next, "layer:layer-3")).toEqual(red);
	});

	it("reads a matched status as resolved, and writes only its hue", () => {
		expect(colorOf(theme, "status:success")).toEqual(resolvePalette(theme).success);
		const next = withColor(theme, "status:success", { ...red, h: 160 });
		expect(next.status.success.h).toBe(160);
		expect(next.status.success.color).toEqual(theme.status.success.color);
	});

	it("turns an alias into a custom color", () => {
		expect(withColor(theme, "alias:ring", red).aliases.ring).toEqual({ custom: red });
	});

	it("unmatching a status keeps its look", () => {
		const next = withMatchAccent(theme, "error", false);
		expect(resolvePalette(next).error).toEqual(resolvePalette(theme).error);
		expect(next.status.error.matchAccent).toBe(false);
	});

	it("maps palette names back to paths", () => {
		expect(pathOfPalette("layer-2")).toBe("layer:layer-2");
		expect(pathOfPalette("on-success")).toBe("statusOn:success");
		expect(pathOfPalette("on-accent-color")).toBe("onAccent");
		expect(pathOfPalette("text-muted")).toBe("textMuted");
		expect(nameOf("accent")).toBe("accent-color");
		expect(nameOf("statusOn:error")).toBe("on-error");
	});
});

describe("layers by hand", () => {
	it("keeps every layer's look", () => {
		const byHand = setLayersByHand(theme, true);
		expect(isByHand(byHand)).toBe(true);
		for (const name of LAYER_NAMES)
			expect(colorOf(byHand, `layer:${name}`)).toEqual(colorOf(theme, `layer:${name}`));
		expect(setLayersByHand(byHand, false).layers.overrides).toEqual({});
	});
});
