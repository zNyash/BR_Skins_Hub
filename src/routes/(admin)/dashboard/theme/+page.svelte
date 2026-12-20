<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import MotionGroup from "$comp/theme/motion-group.svelte";
	import RadiusGroup from "$comp/theme/radius-group.svelte";
	import ThemePanel, { type PanelState } from "$comp/theme/theme-panel.svelte";
	import Preview from "./components/preview.svelte";
	import { DEFAULT_THEME } from "$lib/theme/default-theme";
	import { loadDraft, saveDraft } from "$lib/theme/draft";
	import { themeToCss } from "$lib/theme/emit";
	import { createHistory } from "$lib/theme/history";
	import type { Theme } from "$lib/theme/model";
	import { parseThemeJson } from "$lib/theme/theme-json";

	type Step = { theme: Theme; hue: number };

	// The hue only previews the default on any page hue; it isn't part of the theme.
	const history = createHistory<Step>({ theme: loadDraft(), hue: 250 });
	let theme = $state(structuredClone(history.current.theme));
	let hue = $state(history.current.hue);
	let canUndo = $state(false);
	let canRedo = $state(false);

	function show(step: Step) {
		theme = structuredClone(step.theme);
		hue = step.hue;
		canUndo = history.canUndo;
		canRedo = history.canRedo;
	}

	function commit(next: Step, group?: string) {
		// A snapshot: the step can hold pieces of the reactive `theme`.
		history.commit($state.snapshot(next) as Step, group);
		show(history.current);
	}

	const undo = () => history.canUndo && show(history.undo());
	const redo = () => history.canRedo && show(history.redo());

	$effect(() => saveDraft($state.snapshot(theme)));

	const panel = $derived.by<PanelState>(() => {
		const { radius, motion, ...colors } = theme;
		void radius;
		void motion;
		return { theme: colors, hue, chroma: null };
	});

	function onchange(next: PanelState, group?: string) {
		commit(
			{ theme: { ...next.theme, radius: theme.radius, motion: theme.motion }, hue: next.hue },
			group
		);
	}

	// Radius and Motion edit `theme` in place; each change becomes a step, a drag being one.
	$effect(() => {
		const shape = JSON.stringify([theme.radius, theme.motion]);
		const current = history.current.theme;
		if (shape === JSON.stringify([current.radius, current.motion])) return;
		history.commit({ theme: $state.snapshot(theme) as Theme, hue }, "shape");
		canUndo = history.canUndo;
		canRedo = history.canRedo;
	});

	// The preview boundary's reset, kept while it shows the error; any edit to the theme retries.
	let resetPreview: (() => void) | null = null;
	$effect(() => {
		JSON.stringify(theme);
		resetPreview?.();
		resetPreview = null;
	});

	let importOpen = $state(false);
	let importText = $state("");
	let importError = $state<string | null>(null);

	async function copy(text: () => string, done: string) {
		try {
			await navigator.clipboard.writeText(text());
			toast.success(done);
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	const copyCss = () => copy(() => themeToCss(theme), t("theme.css_copied"));
	const copyJson = () =>
		copy(() => JSON.stringify($state.snapshot(theme), null, "\t"), t("theme.json_copied"));

	async function reset() {
		const confirmed = await askConfirm({
			title: t("theme.reset_title"),
			description: t("theme.reset_text"),
			confirmLabel: t("theme.reset_confirm"),
			cancelLabel: t("common.cancel"),
			destructive: true
		});
		if (confirmed) commit({ theme: structuredClone(DEFAULT_THEME), hue });
	}

	function openImport() {
		importText = "";
		importError = null;
		importOpen = true;
	}

	function submitImport(event: SubmitEvent) {
		event.preventDefault();
		const result = parseThemeJson(importText, t);
		if (!result.ok) {
			importError = result.error;
			return;
		}
		commit({ theme: result.theme, hue });
		importOpen = false;
		toast.success(t("theme.imported"));
	}
</script>

<div class="@container h-full overflow-y-auto p-4 min-[900px]:p-6">
	<div class="flex flex-col gap-4 min-[900px]:gap-6">
		<header class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex min-w-0 flex-1 flex-col gap-1">
				<h1 class="text-page-title">{t("dashboard.section.theme")}</h1>
				<p class="hidden text-caption text-text-muted min-[900px]:block">
					{t("theme.draft_saved")}
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<Button
					variant="ghost"
					size="icon"
					aria-label={t("theme.panel.undo")}
					disabled={!canUndo}
					onclick={undo}
				>
					<Icon name="undo-2" />
				</Button>
				<Button
					variant="ghost"
					size="icon"
					aria-label={t("theme.panel.redo")}
					disabled={!canRedo}
					onclick={redo}
				>
					<Icon name="redo-2" />
				</Button>
				<DropdownMenu.Root>
					<DropdownMenu.Trigger>
						{#snippet child({ props })}
							<Button {...props} variant="secondary" size="icon" aria-label={t("theme.more")}>
								<Icon name="ellipsis" />
							</Button>
						{/snippet}
					</DropdownMenu.Trigger>
					<DropdownMenu.Content align="end">
						<DropdownMenu.Item onSelect={openImport}>
							<Icon name="upload" class="size-4" />
							{t("theme.import_json")}
						</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={copyJson}>
							<Icon name="copy" class="size-4" />
							{t("theme.copy_json")}
						</DropdownMenu.Item>
						<DropdownMenu.Item onSelect={reset}>
							<Icon name="rotate-ccw" class="size-4" />
							{t("theme.reset")}
						</DropdownMenu.Item>
					</DropdownMenu.Content>
				</DropdownMenu.Root>
				<Button onclick={copyCss}>
					<Icon name="copy" />
					{t("theme.copy_css")}
				</Button>
			</div>
		</header>

		<!-- Narrow: the preview comes first. Wide: the preview left, the panel as a column on the right. -->
		<div
			class="flex flex-col gap-4 @min-[1000px]:flex-row @min-[1000px]:items-start @min-[1000px]:gap-6"
		>
			<div class="min-w-0 flex-1 @min-[1000px]:sticky @min-[1000px]:top-6">
				<!-- One bad token mustn't take the controls down with the preview; the next edit retries. -->
				<svelte:boundary onerror={(_, reset) => (resetPreview = reset)}>
					<Preview {theme} {hue} />
					{#snippet failed(error)}
						<p role="alert" class="rounded-xl bg-layer-1 p-4 text-caption text-error">
							{t("theme.preview_failed", { error: (error as Error).message })}
						</p>
					{/snippet}
				</svelte:boundary>
			</div>

			<div
				class="flex max-h-[calc(100dvh-48px)] min-h-0 flex-col overflow-hidden rounded-xl bg-layer-1 @min-[1000px]:sticky @min-[1000px]:top-6 @min-[1000px]:w-[360px] @min-[1000px]:shrink-0"
			>
				<ThemePanel
					value={panel}
					{onchange}
					onsettle={() => history.endGroup()}
					onundo={undo}
					onredo={redo}
				>
					{#snippet extra()}
						<!-- Pointer up and blur end a drag or an edit: the next change is a new step. -->
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<div
							class="flex flex-col gap-4"
							onpointerup={() => history.endGroup()}
							onfocusout={() => history.endGroup()}
						>
							<section class="flex flex-col gap-2">
								<h3 class="px-2 text-label tracking-wide text-text-muted uppercase">
									{t("theme.group.radius")}
								</h3>
								<div class="flex flex-col gap-3 px-2">
									<RadiusGroup bind:radius={theme.radius} />
								</div>
							</section>
							<section class="flex flex-col gap-2">
								<h3 class="px-2 text-label tracking-wide text-text-muted uppercase">
									{t("theme.group.motion")}
								</h3>
								<div class="flex flex-col gap-3 px-2">
									<MotionGroup bind:motion={theme.motion} />
								</div>
							</section>
						</div>
					{/snippet}
					{#snippet actions()}{/snippet}
				</ThemePanel>
			</div>
		</div>
	</div>
</div>

<Dialog.Root bind:open={importOpen}>
	<Dialog.Content closeLabel={t("common.close")} class="sm:max-w-lg">
		<form class="flex flex-col gap-4" onsubmit={submitImport}>
			<Dialog.Header>
				<Dialog.Title>{t("theme.import_json")}</Dialog.Title>
				<Dialog.Description>{t("theme.import_text")}</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-2">
				<Textarea
					bind:value={importText}
					aria-label={t("theme.import_field")}
					aria-invalid={importError ? true : undefined}
					aria-describedby={importError ? "import-error" : undefined}
					class="h-48 bg-layer-2 font-mono text-caption"
					oninput={() => (importError = null)}
				/>
				{#if importError}
					<p id="import-error" class="text-caption text-error">{importError}</p>
				{/if}
			</div>
			<Dialog.Footer>
				<Button variant="secondary" onclick={() => (importOpen = false)}
					>{t("common.cancel")}</Button
				>
				<Button type="submit" disabled={importText.trim() === ""}>{t("theme.import")}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
