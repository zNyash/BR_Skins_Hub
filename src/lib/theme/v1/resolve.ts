import { sampleSeries } from "../bezier";
import { fmtH, formatOklch, parseColor, type Oklch } from "../color";
import {
	CHROMA_RANGE,
	LAYER_NAMES,
	LIGHTNESS_RANGE,
	STATUS_NAMES,
	type Chroma,
	type HueSource,
	type PaletteName,
	type PlayerTheme,
	type Token
} from "./model";

export function hueCss(src: HueSource): string {
	if (src.kind === "page") return "var(--hue)";
	if (src.kind === "fixed") return fmtH(src.deg);
	const sign = src.deg < 0 ? "-" : "+";
	return `calc(var(--hue) ${sign} ${fmtH(Math.abs(src.deg))})`;
}

export function hueValue(src: HueSource, pageHue: number): number {
	if (src.kind === "fixed") return src.deg;
	const deg = src.kind === "offset" ? pageHue + src.deg : pageHue;
	return ((deg % 360) + 360) % 360;
}

const chromaAt = (chroma: Chroma, l: number) =>
	chroma.kind === "fixed" ? chroma.c : Number((l * chroma.factor).toFixed(3));

function parseOrThrow(css: string): Oklch {
	const color = parseColor(css);
	if (!color) throw new Error(`Invalid color: ${css}`);
	return color;
}

// Follow-lightness chroma is applied here, so every derived token comes out with a fixed C.
function fixChroma(token: Token): Token {
	if (token.kind === "manual") return token;
	return { ...token, chroma: { kind: "fixed", c: chromaAt(token.chroma, token.l) } };
}

// L and C a linked status color copies from the accent (or on-accent).
function lightnessAndChroma(token: Token): { l: number; c: number } {
	if (token.kind === "manual") return parseOrThrow(token.css);
	return { l: token.l, c: chromaAt(token.chroma, token.l) };
}

function linked(source: Token, deg: number): Token {
	const { l, c } = lightnessAndChroma(source);
	return { kind: "derived", l, chroma: { kind: "fixed", c }, hue: { kind: "fixed", deg } };
}

export function resolvePalette(theme: PlayerTheme): Record<PaletteName, Token> {
	const { layers } = theme;
	const ls = sampleSeries(layers.l, LAYER_NAMES, LIGHTNESS_RANGE);
	const cs =
		layers.chroma.kind === "series"
			? sampleSeries(layers.chroma.series, LAYER_NAMES, CHROMA_RANGE)
			: null;

	const out = {} as Record<PaletteName, Token>;
	for (const name of LAYER_NAMES) {
		const l = ls[name];
		const chroma: Chroma = cs ? { kind: "fixed", c: cs[name] } : (layers.chroma as Chroma);
		out[name] = fixChroma(
			layers.overrides[name] ?? { kind: "derived", l, chroma, hue: layers.hue }
		);
	}

	out.text = fixChroma(theme.text);
	out["text-muted"] = fixChroma(theme.textMuted);
	out["accent-color"] = fixChroma(theme.accent);
	out["on-accent-color"] = fixChroma(theme.onAccent);

	for (const name of STATUS_NAMES) {
		const entry = theme.status[name];
		out[name] = entry.linked ? linked(theme.accent, entry.hue) : fixChroma(entry.color);
		if (name === "destructive") continue;
		out[`on-${name}`] =
			entry.linked || !entry.on ? linked(theme.onAccent, entry.hue) : fixChroma(entry.on);
	}

	out.overlay = fixChroma(theme.overlay);
	return out;
}

export function tokenCss(token: Token): string {
	if (token.kind === "manual") {
		const { l, c, h, alpha } = parseOrThrow(token.css);
		return formatOklch(l, c, fmtH(h), alpha);
	}
	return formatOklch(token.l, chromaAt(token.chroma, token.l), hueCss(token.hue), token.alpha);
}

export function tokenAt(token: Token, pageHue: number): Oklch {
	if (token.kind === "manual") return parseOrThrow(token.css);
	return {
		l: token.l,
		c: chromaAt(token.chroma, token.l),
		h: hueValue(token.hue, pageHue),
		alpha: token.alpha ?? 1
	};
}

// A swatch for the controls: the hue as a number, and nothing shown for a color that won't parse.
export function swatchCss(token: Token, pageHue: number): string {
	try {
		const { l, c, h, alpha } = tokenAt(token, pageHue);
		return formatOklch(l, c, fmtH(h), alpha);
	} catch {
		return "transparent";
	}
}
