export function clampHue(value: unknown): number | null {
	if (typeof value !== "number" || !Number.isFinite(value)) return null;
	return Math.min(360, Math.max(0, value));
}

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

export function parseHue(input: string): number | null {
	const text = input.trim();
	if (text === "") return null;
	const value = Number(text);
	return Number.isFinite(value) ? clampHue(Math.round(value)) : null;
}
