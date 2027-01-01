<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate, invalidateAll } from "$app/navigation";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import { SITE_HUE } from "$lib/theme-color";
	import { contrastReport } from "$lib/theme/contrast";
	import { siteDefaultPlayerTheme } from "$lib/theme/default-theme";
	import { exportThemeFile, parseThemeFile } from "$lib/theme/player-theme";
	import { downloadJson, fileDrop, pickJsonFile, themeFileName } from "$lib/theme/theme-files";
	import ThemePanel, { type PanelState } from "$comp/theme/theme-panel.svelte";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { errorMessage } from "../save-profile";
	import {
		closeThemeEditor,
		editTheme,
		isDirty,
		redoTheme,
		settleThemeEditor,
		themeEditor,
		undoTheme
	} from "$lib/theme/theme-editor.svelte";

	// The shell only mounts this while the editor is open, so the draft is there.
	const draft = $derived(themeEditor.draft!);
	const pageHue = $derived(draft.hue ?? SITE_HUE);
	const contrast = $derived(contrastReport(draft.theme, pageHue));
	const panel = $derived<PanelState>({
		theme: draft.theme,
		hue: pageHue,
		chroma: themeEditor.chroma
	});
	// The dashboard's panel has no intensity; staff edits keep the page's own.
	function onchange(next: PanelState, group?: string) {
		editTheme(
			{ draft: { theme: next.theme, hue: next.hue }, chroma: next.chroma ?? themeEditor.chroma },
			group
		);
	}
	const title = $derived(
		themeEditor.target?.staff
			? t("profile.theme_editor.title_staff", { name: page.data.player?.name ?? "" })
			: t("profile.theme_editor.title")
	);

	let busy = $state(false);

	async function save() {
		const target = themeEditor.target;
		if (!target || busy) return;
		busy = true;
		try {
			await request(target.staff ? `/api/players/${target.player_id}/theme` : "/api/me/theme", {
				method: "PUT",
				body: {
					theme: JSON.stringify(draft.theme),
					hue: draft.hue,
					...(target.staff ? {} : { chroma_scale: themeEditor.chroma }),
					// The saved value: a pending switch in the settings window stays pending and saves with it.
					copyable: page.data.page_theme?.copyable ?? false
				}
			});
		} catch (err) {
			toast.error(errorMessage(err, t("profile.theme_editor.save_failed")));
			busy = false;
			return;
		}
		// Readability never blocks a save; it only earns a notice.
		if (contrast.some((row) => !row.pass)) toast.warning(t("profile.theme.contrast_notice"));
		else toast.success(t("profile.theme_editor.saved"));
		// The own theme is also the viewer's look (root data); a staff edit only touches this page.
		await (target.staff ? invalidate(`app:player:${target.osu_id}`) : invalidateAll());
		themeEditor.saves += 1;
		// Closed only now, so the preview gives way to the saved look without a flash of the old one.
		closeThemeEditor();
		busy = false;
	}

	async function cancel() {
		if (isDirty()) {
			const confirmed = await askConfirm({
				title: t("profile.theme_editor.discard_title"),
				description: t("profile.theme_editor.discard_text"),
				confirmLabel: t("profile.theme_editor.discard"),
				cancelLabel: t("common.cancel"),
				destructive: true
			});
			if (!confirmed) return;
		}
		closeThemeEditor();
	}

	async function reset() {
		const confirmed = await askConfirm({
			title: t("theme.reset_title"),
			description: t("profile.theme_editor.reset_text"),
			confirmLabel: t("theme.reset_confirm"),
			cancelLabel: t("common.cancel"),
			destructive: true
		});
		if (confirmed)
			editTheme({
				draft: { ...draft, theme: siteDefaultPlayerTheme() },
				chroma: themeEditor.chroma
			});
	}

	function exportFile() {
		const name = themeFileName(page.data.player?.name ?? "");
		downloadJson(name, exportThemeFile($state.snapshot(draft)));
	}

	function importText(text: string) {
		const result = parseThemeFile(text, t);
		if (!result.ok) {
			toast.error(result.error);
			return;
		}
		// A plain generator theme carries no hue, so the page keeps its own.
		editTheme({
			draft: { theme: result.file.theme, hue: result.file.hue ?? draft.hue },
			chroma: themeEditor.chroma
		});
		toast.success(t("theme.imported"));
	}

	const importFailed = (message: string) => toast.error(message);
</script>

<!-- A .json file dropped anywhere on the editor imports it, like Import file. -->
<div
	class="flex min-h-0 flex-1 flex-col data-dropping:ring-2 data-dropping:ring-accent-color data-dropping:ring-inset"
	{@attach fileDrop(importText, importFailed)}
>
	<header class="flex items-center gap-2 border-b border-layer-2 px-4 py-3">
		<h2 class="min-w-0 flex-1 truncate text-section-title">{title}</h2>
		<Button
			variant="ghost"
			size="icon"
			aria-label={t("theme.panel.undo")}
			disabled={!themeEditor.canUndo}
			onclick={undoTheme}
		>
			<Icon name="undo-2" />
		</Button>
		<Button
			variant="ghost"
			size="icon"
			aria-label={t("theme.panel.redo")}
			disabled={!themeEditor.canRedo}
			onclick={redoTheme}
		>
			<Icon name="redo-2" />
		</Button>
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						variant="ghost"
						size="icon"
						aria-label={t("profile.theme_editor.more")}
					>
						<Icon name="ellipsis" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end">
				<DropdownMenu.Item onSelect={() => pickJsonFile(importText, importFailed)}>
					<Icon name="upload" class="size-4" />
					{t("theme.import_file")}
				</DropdownMenu.Item>
				<DropdownMenu.Item onSelect={exportFile}>
					<Icon name="download" class="size-4" />
					{t("theme.export_file")}
				</DropdownMenu.Item>
				<DropdownMenu.Item onSelect={reset}>
					<Icon name="rotate-ccw" class="size-4" />
					{t("profile.theme_editor.reset")}
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		<Button variant="ghost" size="icon" aria-label={t("common.close")} onclick={cancel}>
			<Icon name="x" />
		</Button>
	</header>

	<ThemePanel
		value={panel}
		{onchange}
		onsettle={settleThemeEditor}
		onundo={undoTheme}
		onredo={redoTheme}
	>
		{#snippet actions()}
			<Button variant="secondary" disabled={busy} onclick={cancel}>{t("common.cancel")}</Button>
			<Button disabled={busy} onclick={save}>{t("common.save")}</Button>
		{/snippet}
	</ThemePanel>
</div>
