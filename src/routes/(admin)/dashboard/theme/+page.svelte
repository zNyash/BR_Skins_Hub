<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import AliasesGroup from "$comp/theme/aliases-group.svelte";
	import GroupCard from "$comp/theme/group-card.svelte";
	import LayersGroup from "$comp/theme/layers-group.svelte";
	import MotionGroup from "$comp/theme/motion-group.svelte";
	import Preview from "./components/preview.svelte";
	import RadiusGroup from "$comp/theme/radius-group.svelte";
	import StatusGroup from "$comp/theme/status-group.svelte";
	import TokenEditor from "$comp/theme/token-editor.svelte";
	import { sampleSeries } from "$lib/theme/bezier";
	import { fmtC } from "$lib/theme/color";
	import { DEFAULT_THEME } from "$lib/theme/default-theme";
	import { loadDraft, saveDraft } from "$lib/theme/draft";
	import { themeToCss } from "$lib/theme/emit";
	import {
		ALIAS_NAMES,
		RADIUS_RANGE,
		RADIUS_STEPS,
		STATUS_NAMES,
		type PaletteName,
		type Token
	} from "$lib/theme/model";
	import { resolvePalette, swatchCss } from "$lib/theme/resolve";
	import { parseThemeJson } from "$lib/theme/theme-json";

	let theme = $state(loadDraft());
	let hue = $state(250);

	$effect(() => saveDraft($state.snapshot(theme)));

	const palette = $derived(resolvePalette(theme));
	const radii = $derived(sampleSeries(theme.radius, RADIUS_STEPS, RADIUS_RANGE));
	const unlinked = $derived(
		STATUS_NAMES.filter((n) => n !== "destructive" && !theme.status[n].linked).length
	);
	const customAliases = $derived(ALIAS_NAMES.filter((n) => "custom" in theme.aliases[n]).length);

	const tokenSummary = (token: Token) =>
		token.kind === "manual"
			? t("dashboard.theme.hand_picked_tag")
			: `L ${token.l} · C ${fmtC(token.chroma.kind === "fixed" ? token.chroma.c : token.l * token.chroma.factor)}`;

	// The preview boundary's reset, kept while it shows the error; any edit to the theme retries.
	let resetPreview: (() => void) | null = null;
	$effect(() => {
		JSON.stringify(theme);
		resetPreview?.();
		resetPreview = null;
	});

	let open = $state({
		layers: true,
		text: false,
		accent: false,
		status: false,
		aliases: false,
		radius: false,
		motion: false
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

	const copyCss = () => copy(() => themeToCss(theme), t("dashboard.theme.css_copied"));
	const copyJson = () =>
		copy(
			() => JSON.stringify($state.snapshot(theme), null, "\t"),
			t("dashboard.theme.json_copied")
		);

	async function reset() {
		const confirmed = await askConfirm({
			title: t("dashboard.theme.reset_title"),
			description: t("dashboard.theme.reset_text"),
			confirmLabel: t("dashboard.theme.reset_confirm"),
			cancelLabel: t("common.cancel"),
			destructive: true
		});
		if (confirmed) theme = structuredClone(DEFAULT_THEME);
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
		theme = result.theme;
		importOpen = false;
		toast.success(t("dashboard.theme.imported"));
	}
</script>

{#snippet swatches(names: PaletteName[])}
	<span class="hidden gap-1 align-middle min-[900px]:inline-flex">
		{#each names as name (name)}
			<span class="size-4 rounded-xs" style:background={swatchCss(palette[name], hue)}></span>
		{/each}
	</span>
{/snippet}

<div class="@container h-full overflow-y-auto p-4 min-[900px]:p-6">
	<div class="flex flex-col gap-4 min-[900px]:gap-6">
		<header class="flex flex-wrap items-center justify-between gap-3">
			<div class="flex min-w-0 flex-1 flex-col gap-1">
				<h1 class="text-page-title">{t("dashboard.section.theme")}</h1>
				<p class="hidden text-caption text-text-muted min-[900px]:block">
					{t("dashboard.theme.draft_saved")}
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<div class="hidden gap-2 min-[900px]:flex">
					<Button variant="ghost" onclick={reset}>
						<Icon name="rotate-ccw" />
						{t("dashboard.theme.reset")}
					</Button>
					<Button variant="secondary" onclick={openImport}>
						<Icon name="upload" />
						{t("dashboard.theme.import_json")}
					</Button>
					<Button variant="secondary" onclick={copyJson}>
						<Icon name="copy" />
						{t("dashboard.theme.copy_json")}
					</Button>
				</div>
				<div class="min-[900px]:hidden">
					<DropdownMenu.Root>
						<DropdownMenu.Trigger>
							{#snippet child({ props })}
								<Button
									{...props}
									variant="secondary"
									size="icon"
									aria-label={t("dashboard.theme.more")}
								>
									<Icon name="ellipsis" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end">
							<DropdownMenu.Item onSelect={openImport}>
								<Icon name="upload" class="size-4" />
								{t("dashboard.theme.import_json")}
							</DropdownMenu.Item>
							<DropdownMenu.Item onSelect={copyJson}>
								<Icon name="copy" class="size-4" />
								{t("dashboard.theme.copy_json")}
							</DropdownMenu.Item>
							<DropdownMenu.Item onSelect={reset}>
								<Icon name="rotate-ccw" class="size-4" />
								{t("dashboard.theme.reset")}
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
				<Button onclick={copyCss}>
					<Icon name="copy" />
					{t("dashboard.theme.copy_css")}
				</Button>
			</div>
		</header>

		<!-- Narrow: the preview comes first and folds. Wide: controls left, sticky preview right. -->
		<div
			class="flex flex-col gap-4 @min-[1000px]:flex-row @min-[1000px]:items-start @min-[1000px]:gap-6"
		>
			<div
				class="order-2 flex min-w-0 flex-col gap-3 @min-[1000px]:order-1 @min-[1000px]:max-w-[520px] @min-[1000px]:flex-[1_1_440px]"
			>
				<GroupCard title={t("dashboard.theme.group.layers")} icon="layers" bind:open={open.layers}>
					{#snippet summary()}crust → layer-5{/snippet}
					<LayersGroup bind:theme {palette} pageHue={hue} />
				</GroupCard>
				<GroupCard title={t("dashboard.theme.group.text")} icon="type" bind:open={open.text}>
					{#snippet summary()}
						{@render swatches(["text", "text-muted"])}
						<span class="hidden min-[900px]:inline">text · text-muted</span>
						<span class="min-[900px]:hidden">{t("dashboard.theme.tokens", { count: 3 })}</span>
					{/snippet}
					<TokenEditor bind:token={theme.text} name="text" pageHue={hue} />
					<TokenEditor bind:token={theme.textMuted} name="text-muted" pageHue={hue} />
					<TokenEditor bind:token={theme.overlay} name="overlay" pageHue={hue} />
				</GroupCard>
				<GroupCard
					title={t("dashboard.theme.group.accent")}
					icon="paintbrush"
					bind:open={open.accent}
				>
					{#snippet summary()}
						{@render swatches(["accent-color", "on-accent-color"])}
						{tokenSummary(theme.accent)}
					{/snippet}
					<TokenEditor bind:token={theme.accent} name="accent-color" pageHue={hue} />
					<TokenEditor bind:token={theme.onAccent} name="on-accent-color" pageHue={hue} />
				</GroupCard>
				<GroupCard
					title={t("dashboard.theme.group.status")}
					icon="circle-check"
					bind:open={open.status}
				>
					{#snippet summary()}
						{@render swatches(["success", "error"])}
						{unlinked === 0
							? t("dashboard.theme.linked_all")
							: t("dashboard.theme.unlinked", { count: unlinked })}
					{/snippet}
					<p class="text-caption text-text-muted">
						{t("dashboard.theme.status_text")}
					</p>
					<StatusGroup bind:theme {palette} pageHue={hue} />
				</GroupCard>
				<GroupCard title={t("dashboard.theme.group.aliases")} icon="link" bind:open={open.aliases}>
					{#snippet summary()}
						{customAliases
							? t("dashboard.theme.mapped_custom", {
									count: ALIAS_NAMES.length - customAliases,
									custom: customAliases
								})
							: t("dashboard.theme.mapped", { count: ALIAS_NAMES.length })}
					{/snippet}
					<AliasesGroup bind:theme {palette} pageHue={hue} />
				</GroupCard>
				<GroupCard
					title={t("dashboard.theme.group.radius")}
					icon="square-round-corner"
					bind:open={open.radius}
				>
					{#snippet summary()}
						<span class="hidden min-[900px]:inline">{Object.values(radii).join(" · ")} px</span>
						<span class="min-[900px]:hidden">{radii.xs}–{radii.xl} px</span>
					{/snippet}
					<RadiusGroup bind:radius={theme.radius} />
				</GroupCard>
				<GroupCard
					title={t("dashboard.theme.group.motion")}
					icon="activity"
					bind:open={open.motion}
				>
					{#snippet summary()}
						{@const d = theme.motion.durations}
						<span class="hidden min-[900px]:inline"
							>{t("dashboard.theme.curves_ms", {
								durations: `${d.fast}/${d.base}/${d.slow}`
							})}</span
						>
						<span class="min-[900px]:hidden">{t("dashboard.theme.curves")}</span>
					{/snippet}
					<MotionGroup bind:motion={theme.motion} />
				</GroupCard>
			</div>

			<div
				class="order-1 min-w-0 @min-[1000px]:sticky @min-[1000px]:top-6 @min-[1000px]:order-2 @min-[1000px]:flex-[999_1_536px]"
			>
				<!-- One bad token mustn't take the controls down with the preview; the next edit retries. -->
				<svelte:boundary onerror={(_, reset) => (resetPreview = reset)}>
					<Preview {theme} bind:hue />
					{#snippet failed(error)}
						<p role="alert" class="rounded-xl bg-layer-1 p-4 text-caption text-error">
							{t("dashboard.theme.preview_failed", { error: (error as Error).message })}
						</p>
					{/snippet}
				</svelte:boundary>
			</div>
		</div>
	</div>
</div>

<Dialog.Root bind:open={importOpen}>
	<Dialog.Content closeLabel={t("common.close")} class="sm:max-w-lg">
		<form class="flex flex-col gap-4" onsubmit={submitImport}>
			<Dialog.Header>
				<Dialog.Title>{t("dashboard.theme.import_json")}</Dialog.Title>
				<Dialog.Description>{t("dashboard.theme.import_text")}</Dialog.Description>
			</Dialog.Header>
			<div class="flex flex-col gap-2">
				<Textarea
					bind:value={importText}
					aria-label={t("dashboard.theme.import_field")}
					aria-invalid={importError ? true : undefined}
					aria-describedby={importError ? "import-error" : undefined}
					class="h-48 font-mono text-caption"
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
				<Button type="submit" disabled={importText.trim() === ""}
					>{t("dashboard.theme.import")}</Button
				>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
