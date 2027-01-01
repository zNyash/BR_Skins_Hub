import { sampleSeries } from "./bezier";
import { fmtH, formatOklch, type Oklch } from "./color";
import {
	CHROMA_RANGE,
	LAYER_NAMES,
	type LayerName,
	LIGHTNESS_RANGE,
	STATUS_NAMES,
	type Color,
	type PaletteName,
	type PlayerTheme
} from "./model";

export const wrapHue = (deg: number) => ((deg % 360) + 360) % 360;

// A following color's hue as CSS: the page hue, or the page hue turned by its offset.
function followHueCss(offset: number): string {
	if (offset === 0) return "var(--hue)";
	const sign = offset < 0 ? "-" : "+";
	return `calc(var(--hue) ${sign} ${fmtH(Math.abs(offset))})`;
}

export function colorCss({ l, c, h, alpha, follow }: Color): string {
	return formatOklch(l, c, follow ? followHueCss(h) : fmtH(h), alpha);
}

/** The color as plain numbers, with a following hue turned into degrees. */
export function colorAt(color: Color, pageHue: number): Oklch {
	return {
		l: color.l,
		c: color.c,
		h: wrapHue(color.follow ? pageHue + color.h : color.h),
		alpha: color.alpha ?? 1
	};
}

// A swatch for the controls: the hue as a number, so it doesn't depend on where it's drawn.
export function swatchCss(color: Color, pageHue: number): string {
	const { l, c, h, alpha } = colorAt(color, pageHue);
	return formatOklch(l, c, fmtH(h), alpha);
}

// L and C copied from the accent (or on-accent) at the status's own hue.
const matched = (source: Color, h: number): Color => ({
	l: source.l,
	c: source.c,
	h,
	follow: false
});

export function resolvePalette(theme: PlayerTheme): Record<PaletteName, Color> {
	const { layers } = theme;
	const ls = sampleSeries(layers.l, LAYER_NAMES, LIGHTNESS_RANGE);
	const cs =
		layers.chroma.kind === "series"
			? sampleSeries(layers.chroma.series, LAYER_NAMES, CHROMA_RANGE)
			: null;

	function layerChroma(name: LayerName, l: number): number {
		if (cs) return cs[name];
		const { chroma } = layers;
		if (chroma.kind === "fixed") return chroma.c;
		if (chroma.kind === "follow") return Number((l * chroma.factor).toFixed(3));
		return 0;
	}

	const out = {} as Record<PaletteName, Color>;
	for (const name of LAYER_NAMES) {
		const l = ls[name];
		const c = layerChroma(name, l);
		out[name] = layers.overrides[name] ?? { l, c, h: layers.hue.h, follow: layers.hue.follow };
	}

	out.text = theme.text;
	out["text-muted"] = theme.textMuted;
	out["accent-color"] = theme.accent;
	out["on-accent-color"] = theme.onAccent;

	for (const name of STATUS_NAMES) {
		const entry = theme.status[name];
		out[name] = entry.matchAccent ? matched(theme.accent, entry.h) : entry.color;
		if (name === "destructive") continue;
		out[`on-${name}`] =
			entry.matchAccent || !entry.on ? matched(theme.onAccent, entry.h) : entry.on;
	}

	out.overlay = theme.overlay;
	return out;
}
