import { clampHue } from "@brskins/ui/hue";

/** The hue behind an avatar's initial: the player's own, else one spread from the osu! id by the golden angle. */
export function fallbackHue(osuId: number, hue?: number | null): number {
	return clampHue(hue) ?? Math.round((osuId * 137.508) % 360);
}

export function initial(name?: string | null): string | null {
	const first = name?.trim().charAt(0);
	return first ? first.toUpperCase() : null;
}
