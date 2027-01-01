import type { Look } from "$lib/look";
import { lookPreview } from "$lib/look-preview.svelte";
import { siteDefaultPlayerTheme } from "$lib/theme/default-theme";
import { createHistory, type History } from "$lib/theme/history";
import type { ThemeFile } from "$lib/theme/player-theme";

// `staff` is an admin editing someone else's page; it saves through the staff route.
export type ThemeEditorTarget = {
	player_id: string;
	osu_id: number;
	hue: number | null;
	staff: boolean;
};

type Step = { draft: ThemeFile; chroma: number };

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

// The editing session's undo history; Save, Cancel and leaving the page drop it.
let history: History<Step> | null = null;

function show(step: Step) {
	themeEditor.draft = structuredClone(step.draft);
	themeEditor.chroma = step.chroma;
	themeEditor.canUndo = history?.canUndo ?? false;
	themeEditor.canRedo = history?.canRedo ?? false;
}

export function openThemeEditor(
	target: ThemeEditorTarget,
	saved: ThemeFile | null,
	chroma: number
) {
	const draft = saved
		? structuredClone(saved)
		: { theme: siteDefaultPlayerTheme(), hue: target.hue };
	// A hue or intensity picked in the settings window but not saved yet carries over. It's the
	// editor's starting point, not a change: it still saves with the theme.
	if (lookPreview.value) {
		draft.hue = lookPreview.value.hue;
		chroma = lookPreview.value.chroma;
	}
	history = createHistory<Step>({ draft, chroma });
	Object.assign(themeEditor, { open: true, minimized: false, target, saved });
	show(history.current);
}

/** Opens the editor on a profile, or brings it back if it's already open. */
export function editPageTheme(
	player: { _id: string; osu_id: number },
	look: Look,
	opts: { staff: boolean; fresh?: boolean }
) {
	// Already open (e.g. shrunk to the pill): bring it back without dropping the draft.
	if (themeEditor.open) {
		themeEditor.minimized = false;
		return;
	}
	const startsFromSaved = !opts.fresh && look.theme;
	openThemeEditor(
		{ player_id: player._id, osu_id: player.osu_id, hue: look.hue, staff: opts.staff },
		startsFromSaved ? { theme: look.theme!, hue: look.hue } : null,
		look.chroma
	);
}

/** Records a change; changes with the same group, until `settleThemeEditor`, are one undo step. */
export function editTheme(step: Step, group?: string) {
	if (!history) return;
	// A snapshot: the step may hold pieces of the reactive draft.
	history.commit($state.snapshot(step) as Step, group);
	show(history.current);
}

export const settleThemeEditor = () => history?.endGroup();

export function undoTheme() {
	if (history?.canUndo) show(history.undo());
}

export function redoTheme() {
	if (history?.canRedo) show(history.redo());
}

export function closeThemeEditor() {
	Object.assign(themeEditor, {
		open: false,
		minimized: false,
		target: null,
		draft: null,
		canUndo: false,
		canRedo: false
	});
	history = null;
	lookPreview.value = null;
}

/** Back where it opened (undoing everything counts) means there's nothing to lose. */
export function isDirty(): boolean {
	return themeEditor.open && history !== null && !history.atStart;
}
