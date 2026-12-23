import { clampHue } from "@brskins/ui/hue";
import { themeOf, type Look } from "$lib/look";
import { colorDeclarations } from "$lib/theme/player-theme";
import { siteDefaultPlayerTheme, SITE_HUE } from "$lib/theme/default-theme";

/** A pale, low-contrast theme, so dark author colors get tested too. */
function paleTheme() {
	const theme = siteDefaultPlayerTheme();
	theme.layers.l = { ...theme.layers.l, from: 30, to: 62 };
	return theme;
}

export const MOCKUP_LOOKS: { label: string; look: Look }[] = [
	{ label: "Site default", look: { hue: null, chroma: 1, theme: null } },
	{ label: "Strong blue", look: { hue: 200, chroma: 2, theme: null } },
	{ label: "Pale theme", look: { hue: 140, chroma: 1, theme: paleTheme() } }
];

/**
 * Every color variable of a look, as an inline style for one subtree. All of them are redeclared
 * (not just --hue), because the page's own tokens were already resolved against the page's hue.
 */
export function scopedLookStyle(look: Look): string {
	const decls = colorDeclarations(themeOf(look)).map(([name, value]) => `--${name}:${value}`);
	return [`--hue:${clampHue(look.hue) ?? SITE_HUE}`, ...decls].join(";");
}
