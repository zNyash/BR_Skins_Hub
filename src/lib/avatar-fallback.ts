import { clampHue } from "@brskins/ui/hue";
import { SITE_HUE } from "./theme-color";

/** The hue behind an avatar's initial: the player's own, else the site's default. */
export function fallbackHue(hue?: number | null): number {
	return clampHue(hue) ?? SITE_HUE;
}

export function initial(name?: string | null): string | null {
	const first = name?.trim().charAt(0);
	return first ? first.toUpperCase() : null;
}
