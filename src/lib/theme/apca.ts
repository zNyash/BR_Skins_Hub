import { clampRgb, type Rgb } from "./color";

// APCA-W3 0.1.9. Returns signed Lc: positive for dark text on light, negative for light on dark.

const luminance = (rgb: Rgb) => {
	const [r, g, b] = clampRgb(rgb);
	return 0.2126729 * r ** 2.4 + 0.7151522 * g ** 2.4 + 0.072175 * b ** 2.4;
};

// Very dark colors count as slightly lighter than they measure
const soften = (y: number) => (y < 0.022 ? y + (0.022 - y) ** 1.414 : y);

export function apcaContrast(text: Rgb, bg: Rgb): number {
	const yt = soften(luminance(text));
	const yb = soften(luminance(bg));
	if (Math.abs(yb - yt) < 0.0005) return 0;
	if (yb > yt) {
		const s = (yb ** 0.56 - yt ** 0.57) * 1.14;
		return (s < 0.1 ? 0 : s - 0.027) * 100;
	}
	const s = (yb ** 0.65 - yt ** 0.62) * 1.14;
	return (s > -0.1 ? 0 : s + 0.027) * 100;
}
