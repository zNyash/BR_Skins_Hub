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
	import ThemePanel, { type PanelState } from "$comp/theme/theme-panel.svelte";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { errorMessage } from "../save-profile";
	import {
		closeThemeEditor,
		editTheme,
		isDirty,
		redoTheme,
		settleThemeEditor,
		themeEditor,
		undoTheme
	} from "../theme-editor.svelte";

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
	let importOpen = $state(false);
	let importText = $state("");
	let importError = $state<string | null>(null);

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

	async function exportJson() {
		try {
			await navigator.clipboard.writeText(exportThemeFile($state.snapshot(draft)));
			toast.success(t("theme.json_copied"));
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	function openImport() {
		importText = "";
		importError = null;
		importOpen = true;
	}

	function submitImport(event: SubmitEvent) {
		event.preventDefault();
		const result = parseThemeFile(importText, t);
		if (!result.ok) {
			importError = result.error;
			return;
		}
		// A plain generator theme carries no hue, so the page keeps its own.
		editTheme({
			draft: { theme: result.file.theme, hue: result.file.hue ?? draft.hue },
			chroma: themeEditor.chroma
		});
		importOpen = false;
		toast.success(t("theme.imported"));
	}
</script>

<div class="flex min-h-0 flex-1 flex-col">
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
				<DropdownMenu.Item onSelect={openImport}>
					<Icon name="upload" class="size-4" />
					{t("theme.import_json")}
				</DropdownMenu.Item>
				<DropdownMenu.Item onSelect={exportJson}>
					<Icon name="copy" class="size-4" />
					{t("theme.copy_json")}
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

<Dialog.Root bind:open={importOpen}>
	<Dialog.Content closeLabel={t("common.close")} class="sm:max-w-lg">
		<form class="flex flex-col gap-4" onsubmit={submitImport}>
			<Dialog.Header>
				<Dialog.Title>{t("theme.import_json")}</Dialog.Title>
				<Dialog.Description>{t("profile.theme_editor.import_text")}</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-2">
				<Textarea
					bind:value={importText}
					aria-label={t("theme.import_field")}
					aria-invalid={importError ? true : undefined}
					aria-describedby={importError ? "theme-import-error" : undefined}
					class="h-48 bg-layer-2 font-mono text-caption"
					oninput={() => (importError = null)}
				/>
				{#if importError}
					<p id="theme-import-error" class="text-caption text-error">{importError}</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button variant="secondary" onclick={() => (importOpen = false)}>
					{t("common.cancel")}
				</Button>
				<Button type="submit" disabled={importText.trim() === ""}>{t("theme.import")}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
