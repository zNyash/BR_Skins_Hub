export function clampHue(value: unknown): number | null {
	if (typeof value !== "number" || !Number.isFinite(value)) return null;
	return Math.min(360, Math.max(0, value));
}

export function parseHue(input: string): number | null {
	const text = input.trim();
	if (text === "") return null;
	const value = Number(text);
	return Number.isFinite(value) ? clampHue(Math.round(value)) : null;
}
