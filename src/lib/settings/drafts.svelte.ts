import { untrack } from "svelte";
import { page } from "$app/state";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import { hasBlankLink } from "$lib/links";
import { lookPreview } from "$lib/look-preview.svelte";
import type { PlayerWithSkins } from "$lib/types";
import { createDraft } from "$lib/unsaved/draft.svelte";
import type { UnsavedGuard } from "$lib/unsaved/guard.svelte";
import { themeEditor } from "$lib/theme/theme-editor.svelte";
import {
	afterThemeSaved,
	appearanceChanged,
	appearanceRequests,
	type Appearance
} from "./appearance";

type Links = NonNullable<PlayerWithSkins["links"]>;
export type Prefs = { use_my_color: boolean; replace_others: boolean };

export type LinksDraft = ReturnType<typeof createDraft<Links>>;
export type AppearanceDraft = ReturnType<typeof createDraft<Appearance>>;
export type PrefsDraft = ReturnType<typeof createDraft<Prefs>>;

/**
 * Every section's pending changes, made while the window initializes. The dialog's content
 * unmounts while the theme sheet is open, so the drafts can't live in the sections.
 */
export function createSettingsDrafts(player: () => PlayerWithSkins, guard: UnsavedGuard) {
	// Compared by content: other saves on the page (color, bio) reload the player with equal links.
	const links = createDraft<Links>({
		loaded: () => player().links ?? [],
		isChanged: (draft, base) => JSON.stringify(draft) !== JSON.stringify(base),
		problem: (draft) => (hasBlankLink(draft) ? t("profile.links.blank") : null),
		// links_base is what this page loaded: the save fails if someone (an admin) changed the links
		// since, instead of quietly overwriting their edit.
		send: (draft) =>
			request("/api/me/profile", {
				method: "PATCH",
				body: { links: draft, links_base: player().links ?? [] }
			})
	});

	const look = $derived(page.data.page_look);
	const hasTheme = $derived(look.theme !== null);
	const savedAppearance = $derived<Appearance>({
		hue: look.hue,
		chroma: look.chroma,
		copyable: page.data.page_theme?.copyable ?? false,
		removed: false
	});

	const appearance = createDraft<Appearance>({
		loaded: () => savedAppearance,
		isChanged: (draft, base) => appearanceChanged(draft, base, hasTheme),
		// In order: a removal goes before the hue/intensity patch that follows it.
		send: async (draft, base) => {
			for (const req of appearanceRequests(draft, base, look.theme)) {
				await request(req.url, { method: req.method, body: req.body });
			}
		}
	});

	const prefs = createDraft<Prefs>({
		loaded: () => ({
			use_my_color: page.data.user?.use_my_color ?? true,
			replace_others: page.data.user?.replace_others ?? false
		}),
		isChanged: (draft, base) =>
			draft.use_my_color !== base.use_my_color || draft.replace_others !== base.replace_others,
		send: (draft) =>
			request("/api/me/preferences", {
				method: "PATCH",
				body: {
					use_my_color: draft.use_my_color,
					replace_others: draft.use_my_color && draft.replace_others
				}
			})
	});

	// Adding reads the guard's list, so it's untracked (the effect would rerun on its own write).
	for (const editor of [links, appearance, prefs]) {
		$effect(() => untrack(() => guard.add(editor)));
	}

	// A save in the theme sheet saved the hue and intensity with the theme and replaced a pending
	// removal, so none of those stay pending. `saves` is bumped after the data reloaded.
	let seenSaves = themeEditor.saves;
	$effect(() => {
		const saves = themeEditor.saves;
		untrack(() => {
			if (saves === seenSaves) return;
			seenSaves = saves;
			appearance.draft = afterThemeSaved(appearance.draft, savedAppearance);
		});
	});

	// Pending hue, intensity and removal recolor the page at once. The sheet owns the preview while
	// it's open; when it closes (and clears it), a draft still pending previews again.
	let previewing = false;
	$effect(() => {
		if (themeEditor.open) return;
		const { hue, chroma, removed } = appearance.draft;
		if (appearance.isDirty()) {
			lookPreview.value = { hue, chroma, theme: removed ? null : look.theme };
			previewing = true;
		} else if (previewing) {
			lookPreview.value = null;
			previewing = false;
		}
	});
	$effect(() => () => {
		if (previewing && !themeEditor.open) lookPreview.value = null;
	});

	return { links, appearance, prefs };
}
