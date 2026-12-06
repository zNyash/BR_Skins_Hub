import { clampHue } from "@brskins/ui/hue";

export function pickHue(
	pageHue: unknown,
	userHue: unknown,
	useMyColor: boolean,
	preview: unknown = null
): number | null {
	const previewed = clampHue(preview);
	if (previewed !== null) return previewed;
	// On a profile page (pageHue is set, even to null) only that player's color counts:
	// a player without one gets the site default, never the visitor's color.
	if (pageHue !== undefined) return clampHue(pageHue);
	return useMyColor ? clampHue(userHue) : null;
}
