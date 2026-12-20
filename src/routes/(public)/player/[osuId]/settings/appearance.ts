import type { PlayerTheme } from "$lib/theme/v1/model";

export type Appearance = {
	hue: number | null;
	chroma: number;
	copyable: boolean;
	removed: boolean;
};

export type Req = {
	url: "/api/me/theme" | "/api/me/profile";
	method: "PUT" | "DELETE" | "PATCH";
	body?: Record<string, unknown>;
};

/** Whether the theme picks any background or text color by hand; intensity leaves those alone. */
export function hasManualColors(theme: PlayerTheme): boolean {
	const tokens = [theme.text, theme.textMuted, ...Object.values(theme.layers.overrides)];
	return tokens.some((token) => token?.kind === "manual");
}

export function appearanceChanged(draft: Appearance, base: Appearance, hasTheme: boolean): boolean {
	if (draft.hue !== base.hue || draft.chroma !== base.chroma) return true;
	return hasTheme && (draft.copyable !== base.copyable || draft.removed !== base.removed);
}

export function appearanceRequests(
	draft: Appearance,
	base: Appearance,
	savedTheme: PlayerTheme | null
): Req[] {
	const hueChanged = draft.hue !== base.hue;
	const chromaChanged = draft.chroma !== base.chroma;

	if (savedTheme && draft.removed) {
		return [
			{ url: "/api/me/theme", method: "DELETE" },
			...profilePatch(draft, hueChanged, chromaChanged)
		];
	}

	// The theme endpoint saves hue and chroma with it, so no separate patch.
	if (savedTheme && draft.copyable !== base.copyable) {
		return [
			{
				url: "/api/me/theme",
				method: "PUT",
				body: {
					theme: JSON.stringify(savedTheme),
					hue: draft.hue,
					copyable: draft.copyable,
					chroma_scale: draft.chroma
				}
			}
		];
	}

	return profilePatch(draft, hueChanged, chromaChanged);
}

function profilePatch(draft: Appearance, hueChanged: boolean, chromaChanged: boolean): Req[] {
	if (!hueChanged && !chromaChanged) return [];
	const body: Record<string, unknown> = {};
	if (hueChanged) body.hue = draft.hue;
	if (chromaChanged) body.chroma_scale = draft.chroma;
	return [{ url: "/api/me/profile", method: "PATCH", body }];
}

// A save inside the theme sheet settles hue, intensity and any removal. A pending "let others
// copy it" switch isn't part of the sheet, so it stays pending.
export function afterThemeSaved(draft: Appearance, saved: Appearance): Appearance {
	return { hue: saved.hue, chroma: saved.chroma, copyable: draft.copyable, removed: false };
}
