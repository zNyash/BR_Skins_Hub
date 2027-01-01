// Apart from the editor's logic, so the root layout and the menus can ask whether it's open without
// downloading the editor.
import type { ThemeFile } from "$lib/theme/player-theme";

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
	// Intensity (0-2) of the page being edited; saved with the theme on the own page.
	chroma: number;
	// Bumped after every successful save, so a window that handed off to the sheet can react.
	saves: number;
	canUndo: boolean;
	canRedo: boolean;
}>({
	open: false,
	minimized: false,
	target: null,
	draft: null,
	saved: null,
	chroma: 1,
	saves: 0,
	canUndo: false,
	canRedo: false
});
