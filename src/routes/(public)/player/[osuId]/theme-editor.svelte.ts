import { lookPreview } from "$lib/look-preview.svelte";
import { DEFAULT_THEME } from "$lib/theme/default-theme";
import type { PlayerTheme, ThemeFile } from "$lib/theme/player-theme";

// `staff` is an admin editing someone else's page; it saves through the staff route.
export type ThemeEditorTarget = {
	player_id: string;
	osu_id: number;
	hue: number | null;
	staff: boolean;
};

// Lives at module level so the editor stays open while the profile's tabs switch.
export const themeEditor = $state<{
	open: boolean;
	minimized: boolean;
	target: ThemeEditorTarget | null;
	draft: ThemeFile | null;
	saved: ThemeFile | null;
}>({ open: false, minimized: false, target: null, draft: null, saved: null });

// What the draft was when the editor opened; a draft equal to it has nothing to lose.
let start = "";

export function siteDefaultTheme(): PlayerTheme {
	const { radius, motion, ...colors } = structuredClone(DEFAULT_THEME);
	void radius;
	void motion;
	return colors;
}

export function openThemeEditor(target: ThemeEditorTarget, saved: ThemeFile | null) {
	const draft = saved ? structuredClone(saved) : { theme: siteDefaultTheme(), hue: target.hue };
	start = JSON.stringify(draft);
	// A hue picked on the Theme card but not saved yet carries over, still unsaved.
	if (lookPreview.value) draft.hue = lookPreview.value.hue;
	Object.assign(themeEditor, { open: true, minimized: false, target, draft, saved });
}

export function closeThemeEditor() {
	Object.assign(themeEditor, { open: false, minimized: false, target: null, draft: null });
	start = "";
	lookPreview.value = null;
}

export function isDirty(): boolean {
	return themeEditor.open && JSON.stringify(themeEditor.draft) !== start;
}
