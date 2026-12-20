import { apcaContrast } from "../apca";
import { clampRgb, oklchToRgb, type Rgb } from "../color";
import { LAYER_NAMES, type PaletteName, type PlayerTheme } from "./model";
import { resolvePalette, tokenAt } from "./resolve";

export type ContrastRow = {
	text: PaletteName;
	bg: PaletteName;
	lc: number;
	min: number;
	pass: boolean;
};

const PAIRS: [text: PaletteName, bg: PaletteName, min: number][] = [
	...LAYER_NAMES.map((bg): [PaletteName, PaletteName, number] => ["text", bg, 60]),
	...LAYER_NAMES.map((bg): [PaletteName, PaletteName, number] => ["text-muted", bg, 45]),
	["on-accent-color", "accent-color", 60],
	["on-success", "success", 60],
	["on-warning", "warning", 60],
	["on-error", "error", 60]
];

export function contrastReport(theme: PlayerTheme, pageHue: number): ContrastRow[] {
	const palette = resolvePalette(theme);
	const rgb = (name: PaletteName): Rgb => clampRgb(oklchToRgb(tokenAt(palette[name], pageHue)));
	return PAIRS.map(([text, bg, min]) => {
		const lc = Math.round(Math.abs(apcaContrast(rgb(text), rgb(bg))) * 10) / 10;
		return { text, bg, lc, min, pass: lc >= min };
	});
}
