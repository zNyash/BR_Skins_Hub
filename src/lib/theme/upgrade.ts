// Turns a version 1 theme into version 2. Only relative imports: Convex runs this in the migration.
import { parseColor } from "./color";
import type { AliasValue, Color, LayerHue, PlayerTheme, StatusEntry, Theme } from "./model";
import type {
	AliasValue as AliasValueV1,
	HueSource,
	PlayerTheme as PlayerThemeV1,
	StatusEntry as StatusEntryV1,
	Theme as ThemeV1,
	Token
} from "./v1/model";

// The precision the emitter writes (L 1 decimal, C 3, H whole, alpha 3), so rounding here never
// changes the CSS.
const round = (n: number, digits: number) => Number(n.toFixed(digits));

function hueOf(hue: HueSource): LayerHue {
	if (hue.kind === "page") return { follow: true, h: 0 };
	return { follow: hue.kind === "offset", h: hue.deg };
}

export function upgradeColor(token: Token): Color {
	if (token.kind === "manual") {
		const parsed = parseColor(token.css);
		// Stored themes were validated, so this only fails on a hand-edited row.
		if (!parsed) throw new Error(`Invalid color: ${token.css}`);
		const color: Color = {
			l: round(parsed.l, 1),
			c: round(parsed.c, 3),
			h: round(parsed.h, 0),
			follow: false
		};
		if (parsed.alpha < 1) color.alpha = round(parsed.alpha, 3);
		return color;
	}
	// A chroma that followed lightness becomes the value it resolved to.
	const c =
		token.chroma.kind === "fixed" ? token.chroma.c : round(token.l * token.chroma.factor, 3);
	const color: Color = { l: token.l, c, ...hueOf(token.hue) };
	if (token.alpha !== undefined) color.alpha = token.alpha;
	return color;
}

const upgradeStatus = (entry: StatusEntryV1): StatusEntry => ({
	matchAccent: entry.linked,
	h: entry.hue,
	color: upgradeColor(entry.color),
	on: entry.on && upgradeColor(entry.on)
});

const mapValues = <K extends string, A, B>(record: Partial<Record<K, A>>, fn: (a: A) => B) =>
	Object.fromEntries(Object.entries(record).map(([k, a]) => [k, fn(a as A)])) as Record<K, B>;

export function upgradePlayerTheme(theme: PlayerThemeV1): PlayerTheme {
	const { layers } = theme;
	return {
		version: 2,
		layers: {
			l: layers.l,
			chroma: layers.chroma,
			hue: hueOf(layers.hue),
			overrides: mapValues(layers.overrides, upgradeColor)
		},
		text: upgradeColor(theme.text),
		textMuted: upgradeColor(theme.textMuted),
		accent: upgradeColor(theme.accent),
		onAccent: upgradeColor(theme.onAccent),
		status: mapValues(theme.status, upgradeStatus),
		overlay: upgradeColor(theme.overlay),
		aliases: mapValues(theme.aliases, (alias: AliasValueV1): AliasValue =>
			"ref" in alias ? alias : { custom: upgradeColor(alias.custom) }
		)
	};
}

export function upgradeTheme(theme: ThemeV1): Theme {
	return { ...upgradePlayerTheme(theme), radius: theme.radius, motion: theme.motion };
}
