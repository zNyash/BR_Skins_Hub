export type Oklch = { l: number; c: number; h: number; alpha: number };
export type Rgb = [r: number, g: number, b: number];

// -- sRGB <-> OKLab (Björn Ottosson's reference matrices) --

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4));
const toGamma = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

export function rgbToOklch(rgb: Rgb, alpha = 1): Oklch {
	const [r, g, b] = rgb.map(toLinear) as Rgb;
	const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
	const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
	const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
	const L = 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s;
	const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
	const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
	const c = Math.hypot(a, bb);
	// Hue of a gray is numeric noise, so pin it to 0.
	const h = c < 0.0001 ? 0 : ((Math.atan2(bb, a) * 180) / Math.PI + 360) % 360;
	return { l: L * 100, c, h, alpha };
}

export function oklchToRgb(o: Pick<Oklch, "l" | "c" | "h">): Rgb {
	const hr = (o.h * Math.PI) / 180;
	const L = o.l / 100;
	const a = o.c * Math.cos(hr);
	const b = o.c * Math.sin(hr);
	const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
	const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
	const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
	const r = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
	const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
	const bl = -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s;
	return [r, g, bl].map(toGamma) as Rgb;
}

const GAMUT_TOLERANCE = 0.0005;

export function inSrgbGamut(o: Pick<Oklch, "l" | "c" | "h">): boolean {
	return oklchToRgb(o).every((v) => v >= -GAMUT_TOLERANCE && v <= 1 + GAMUT_TOLERANCE);
}

export function clampRgb(rgb: Rgb): Rgb {
	return rgb.map((v) => Math.min(1, Math.max(0, v))) as Rgb;
}

// For the native color picker, which only takes #rrggbb.
export function oklchToHex(o: Pick<Oklch, "l" | "c" | "h">): string {
	const byte = (v: number) =>
		Math.round(v * 255)
			.toString(16)
			.padStart(2, "0");
	return `#${clampRgb(oklchToRgb(o)).map(byte).join("")}`;
}

// -- Parsing --

const NUM = "[+-]?(?:\\d+\\.?\\d*|\\.\\d+)";
const num = new RegExp(`^${NUM}$`);
const pct = new RegExp(`^${NUM}%$`);

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

function parseAlpha(s: string | undefined): number | null {
	if (s === undefined) return 1;
	if (pct.test(s)) return clamp01(parseFloat(s) / 100);
	if (num.test(s)) return clamp01(parseFloat(s));
	return null;
}

function parseHex(hex: string): Oklch | null {
	if (!/^[0-9a-f]+$/.test(hex) || ![3, 4, 6, 8].includes(hex.length)) return null;
	const full = hex.length <= 4 ? [...hex].map((ch) => ch + ch).join("") : hex;
	const byte = (i: number) => parseInt(full.slice(i * 2, i * 2 + 2), 16) / 255;
	const alpha = full.length === 8 ? byte(3) : 1;
	return rgbToOklch([byte(0), byte(1), byte(2)], alpha);
}

// Splits "a b c / d" and "a, b, c, d" into channels plus an optional alpha
function splitArgs(body: string): { channels: string[]; alpha?: string } | null {
	const [main, ...rest] = body.split("/");
	if (rest.length > 1) return null;
	const channels = main
		.trim()
		.split(/[\s,]+/)
		.filter(Boolean);
	if (rest.length === 0) {
		// legacy comma syntax carries alpha as a 4th channel
		if (channels.length === 4) return { channels: channels.slice(0, 3), alpha: channels[3] };
		return { channels };
	}
	return { channels, alpha: rest[0].trim() };
}

function parseRgbFn(body: string): Oklch | null {
	const args = splitArgs(body);
	if (!args || args.channels.length !== 3) return null;
	const rgb: number[] = [];
	for (const ch of args.channels) {
		if (pct.test(ch)) rgb.push(clamp01(parseFloat(ch) / 100));
		else if (num.test(ch)) rgb.push(clamp01(parseFloat(ch) / 255));
		else return null;
	}
	const alpha = parseAlpha(args.alpha);
	return alpha === null ? null : rgbToOklch(rgb as Rgb, alpha);
}

function hslToRgb(h: number, s: number, l: number): Rgb {
	const k = (n: number) => (n + h / 30) % 12;
	const a = s * Math.min(l, 1 - l);
	const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
	return [f(0), f(8), f(4)];
}

function parseHslFn(body: string): Oklch | null {
	const args = splitArgs(body);
	if (!args || args.channels.length !== 3) return null;
	const [hs, ss, ls] = args.channels;
	const hue = hs.replace(/deg$/, "");
	if (!num.test(hue) || !pct.test(ss) || !pct.test(ls)) return null;
	const h = ((parseFloat(hue) % 360) + 360) % 360;
	const rgb = hslToRgb(h, clamp01(parseFloat(ss) / 100), clamp01(parseFloat(ls) / 100));
	const alpha = parseAlpha(args.alpha);
	return alpha === null ? null : rgbToOklch(rgb, alpha);
}

function parseOklchFn(body: string): Oklch | null {
	const args = splitArgs(body);
	if (!args || args.channels.length !== 3) return null;
	const [ls, cs, hs] = args.channels;
	let l: number;
	if (pct.test(ls)) l = parseFloat(ls);
	else if (num.test(ls)) l = parseFloat(ls) * 100;
	else return null;
	if (!num.test(cs)) return null;
	const hue = hs.replace(/deg$/, "");
	if (!num.test(hue)) return null;
	const alpha = parseAlpha(args.alpha);
	if (alpha === null) return null;
	return {
		l: Math.min(100, Math.max(0, l)),
		c: Math.max(0, parseFloat(cs)),
		h: ((parseFloat(hue) % 360) + 360) % 360,
		alpha
	};
}

export function parseColor(input: string): Oklch | null {
	const s = input.trim().toLowerCase();
	if (s.startsWith("#")) return parseHex(s.slice(1));
	const m = /^(rgba?|hsla?|oklch)\(([^()]*)\)$/.exec(s);
	if (!m) return null;
	if (m[1].startsWith("rgb")) return parseRgbFn(m[2]);
	if (m[1].startsWith("hsl")) return parseHslFn(m[2]);
	return parseOklchFn(m[2]);
}

// -- Output formatting (rounding rules: L 1 decimal, C 3 decimals, H whole) --

const trim = (n: number, digits: number) => String(Number(n.toFixed(digits)));

export const fmtL = (l: number) => `${trim(l, 1)}%`;
export const fmtC = (c: number) => trim(c, 3);
export const fmtH = (h: number) => trim(h, 0);

export function formatOklch(l: number, c: number, hueCss: string, alpha?: number): string {
	const a = alpha !== undefined && alpha < 1 ? ` / ${trim(alpha, 3)}` : "";
	return `oklch(${fmtL(l)} ${fmtC(c)} ${hueCss}${a})`;
}
