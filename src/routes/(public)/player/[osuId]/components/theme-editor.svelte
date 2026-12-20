<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate, invalidateAll } from "$app/navigation";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import { SITE_HUE } from "$lib/theme-color";
	import { contrastReport } from "$lib/theme/v1/contrast";
	import { fmtC } from "$lib/theme/color";
	import { ALIAS_NAMES, STATUS_NAMES, type PaletteName, type Token } from "$lib/theme/v1/model";
	import { exportThemeFile, parseThemeFile } from "$lib/theme/v1/player-theme";
	import { resolvePalette, swatchCss } from "$lib/theme/v1/resolve";
	import AliasesGroup from "$comp/theme/aliases-group.svelte";
	import ContrastList from "$comp/theme/contrast-list.svelte";
	import GroupCard from "$comp/theme/group-card.svelte";
	import LayersGroup from "$comp/theme/layers-group.svelte";
	import StatusGroup from "$comp/theme/status-group.svelte";
	import TokenEditor from "$comp/theme/token-editor.svelte";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { errorMessage } from "../save-profile";
	import { closeThemeEditor, isDirty, siteDefaultTheme, themeEditor } from "../theme-editor.svelte";

	// The shell only mounts this while the editor is open, so the draft is there.
	const draft = $derived(themeEditor.draft!);
	const pageHue = $derived(draft.hue ?? SITE_HUE);
	const palette = $derived(resolvePalette(draft.theme));
	const contrast = $derived(contrastReport(draft.theme, pageHue));
	const unlinked = $derived(
		STATUS_NAMES.filter((n) => n !== "destructive" && !draft.theme.status[n].linked).length
	);
	const customAliases = $derived(
		ALIAS_NAMES.filter((n) => "custom" in draft.theme.aliases[n]).length
	);
	const title = $derived(
		themeEditor.target?.staff
			? t("profile.theme_editor.title_staff", { name: page.data.player?.name ?? "" })
			: t("profile.theme_editor.title")
	);

	const tokenSummary = (token: Token) =>
		token.kind === "manual"
			? t("theme.hand_picked_tag")
			: `L ${token.l} · C ${fmtC(token.chroma.kind === "fixed" ? token.chroma.c : token.l * token.chroma.factor)}`;

	let open = $state({
		layers: true,
		text: false,
		accent: false,
		status: false,
		overlay: false,
		aliases: false
	});

	let busy = $state(false);
	let importOpen = $state(false);
	let importText = $state("");
	let importError = $state<string | null>(null);

	const setHue = (hue: number) => (draft.hue = hue);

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
		if (confirmed) draft.theme = siteDefaultTheme();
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
		draft.theme = result.file.theme;
		if (result.file.hue !== null) draft.hue = result.file.hue;
		importOpen = false;
		toast.success(t("theme.imported"));
	}
</script>

{#snippet swatches(names: PaletteName[])}
	<span class="inline-flex gap-1 align-middle">
		{#each names as name (name)}
			<span class="size-4 rounded-xs" style:background={swatchCss(palette[name], pageHue)}></span>
		{/each}
	</span>
{/snippet}

<div class="flex min-h-0 flex-1 flex-col">
	<header class="flex items-center gap-2 border-b border-layer-2 px-4 py-3">
		<h2 class="min-w-0 flex-1 truncate text-section-title">{title}</h2>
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

	<div class="@container flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain p-4">
		<p class="text-caption text-text-muted">{t("profile.theme_editor.hint")}</p>
		<HuePicker
			label={t("profile.theme_editor.hue")}
			hueLabel={t("common.hue")}
			hueValueLabel={t("common.hue_value")}
			value={pageHue}
			onPreview={setHue}
			onSlide={setHue}
			onPick={setHue}
		/>
		<!-- The group cards are built for a card on layer-1 over the page. Here they sit on the
		     layer-1 panel, so everything inside moves one layer up. The first box keeps the real values,
		     because a variable defined from another one on the same element would read the moved value. -->
		<div
			class="contents"
			style="--up-1: var(--layer-2); --up-2: var(--layer-3); --up-3: var(--layer-4); --up-4: var(--layer-5)"
		>
			<div
				class="contents"
				style="--layer-1: var(--up-1); --layer-2: var(--up-2); --layer-3: var(--up-3); --layer-4: var(--up-4)"
			>
				<GroupCard title={t("theme.group.layers")} icon="layers" bind:open={open.layers}>
					{#snippet summary()}crust → layer-5{/snippet}
					<LayersGroup bind:theme={draft.theme} {palette} {pageHue} />
				</GroupCard>
				<GroupCard title={t("theme.group.text")} icon="type" bind:open={open.text}>
					{#snippet summary()}{@render swatches(["text", "text-muted"])}{/snippet}
					<TokenEditor bind:token={draft.theme.text} name="text" {pageHue} />
					<TokenEditor bind:token={draft.theme.textMuted} name="text-muted" {pageHue} />
				</GroupCard>
				<GroupCard title={t("theme.group.accent")} icon="paintbrush" bind:open={open.accent}>
					{#snippet summary()}
						{@render swatches(["accent-color", "on-accent-color"])}
						{tokenSummary(draft.theme.accent)}
					{/snippet}
					<TokenEditor bind:token={draft.theme.accent} name="accent-color" {pageHue} />
					<TokenEditor bind:token={draft.theme.onAccent} name="on-accent-color" {pageHue} />
				</GroupCard>
				<GroupCard title={t("theme.group.status")} icon="circle-check" bind:open={open.status}>
					{#snippet summary()}
						{@render swatches(["success", "error"])}
						{unlinked === 0 ? t("theme.linked_all") : t("theme.unlinked", { count: unlinked })}
					{/snippet}
					<p class="text-caption text-text-muted">{t("theme.status_text")}</p>
					<StatusGroup bind:theme={draft.theme} {palette} {pageHue} />
				</GroupCard>
				<GroupCard
					title={t("profile.theme_editor.overlay")}
					icon="layers-2"
					bind:open={open.overlay}
				>
					{#snippet summary()}{tokenSummary(draft.theme.overlay)}{/snippet}
					<TokenEditor bind:token={draft.theme.overlay} name="overlay" {pageHue} />
				</GroupCard>
				<GroupCard title={t("theme.group.aliases")} icon="link" bind:open={open.aliases}>
					{#snippet summary()}
						{customAliases
							? t("theme.mapped_custom", {
									count: ALIAS_NAMES.length - customAliases,
									custom: customAliases
								})
							: t("theme.mapped", { count: ALIAS_NAMES.length })}
					{/snippet}
					<AliasesGroup bind:theme={draft.theme} {palette} {pageHue} />
				</GroupCard>
			</div>
		</div>
		<ContrastList rows={contrast} />
	</div>

	<footer class="flex justify-end gap-2 border-t border-layer-2 px-4 py-3">
		<Button variant="secondary" disabled={busy} onclick={cancel}>{t("common.cancel")}</Button>
		<Button disabled={busy} onclick={save}>{t("common.save")}</Button>
	</footer>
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
