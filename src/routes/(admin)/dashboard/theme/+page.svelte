<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import AliasesGroup from "./components/aliases-group.svelte";
	import GroupCard from "./components/group-card.svelte";
	import LayersGroup from "./components/layers-group.svelte";
	import MotionGroup from "./components/motion-group.svelte";
	import Preview from "./components/preview.svelte";
	import RadiusGroup from "./components/radius-group.svelte";
	import StatusGroup from "./components/status-group.svelte";
	import TokenEditor from "./components/token-editor.svelte";
	import { sampleSeries } from "./bezier";
	import { fmtC } from "./color";
	import { DEFAULT_THEME } from "./default-theme";
	import { loadDraft, saveDraft } from "./draft";
	import { themeToCss } from "./emit";
	import {
		ALIAS_NAMES,
		RADIUS_RANGE,
		RADIUS_STEPS,
		STATUS_NAMES,
		type PaletteName,
		type Token
	} from "./model";
	import { resolvePalette, swatchCss } from "./resolve";
	import { parseThemeJson } from "./theme-json";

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
			? "hand-picked"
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

	const copyCss = () => copy(() => themeToCss(theme), "CSS copied");
	const copyJson = () =>
		copy(() => JSON.stringify($state.snapshot(theme), null, "\t"), "JSON copied");

	async function reset() {
		const confirmed = await askConfirm({
			title: "Reset to default?",
			description: "The draft is replaced by the site's current theme.",
			confirmLabel: "Reset",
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
		const result = parseThemeJson(importText);
		if (!result.ok) {
			importError = result.error;
			return;
		}
		theme = result.theme;
		importOpen = false;
		toast.success("Theme imported");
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
				<h1 class="text-page-title">Theme</h1>
				<p class="hidden text-caption text-text-muted min-[900px]:block">
					Draft saved in this browser
				</p>
			</div>
			<div class="flex flex-wrap gap-2">
				<div class="hidden gap-2 min-[900px]:flex">
					<Button variant="ghost" onclick={reset}>
						<Icon name="rotate-ccw" />
						Reset to default
					</Button>
					<Button variant="secondary" onclick={openImport}>
						<Icon name="upload" />
						Import JSON
					</Button>
					<Button variant="secondary" onclick={copyJson}>
						<Icon name="copy" />
						Copy JSON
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
									aria-label="More: import, copy JSON, reset"
								>
									<Icon name="ellipsis" />
								</Button>
							{/snippet}
						</DropdownMenu.Trigger>
						<DropdownMenu.Content align="end">
							<DropdownMenu.Item onSelect={openImport}>
								<Icon name="upload" class="size-4" />
								Import JSON
							</DropdownMenu.Item>
							<DropdownMenu.Item onSelect={copyJson}>
								<Icon name="copy" class="size-4" />
								Copy JSON
							</DropdownMenu.Item>
							<DropdownMenu.Item onSelect={reset}>
								<Icon name="rotate-ccw" class="size-4" />
								Reset to default
							</DropdownMenu.Item>
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
				<Button onclick={copyCss}>
					<Icon name="copy" />
					Copy CSS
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
				<GroupCard title="Layers" icon="layers" bind:open={open.layers}>
					{#snippet summary()}crust → layer-5{/snippet}
					<LayersGroup bind:theme {palette} pageHue={hue} />
				</GroupCard>
				<GroupCard title="Text" icon="type" bind:open={open.text}>
					{#snippet summary()}
						{@render swatches(["text", "text-muted"])}
						<span class="hidden min-[900px]:inline">text · text-muted</span>
						<span class="min-[900px]:hidden">3 tokens</span>
					{/snippet}
					<TokenEditor bind:token={theme.text} name="text" pageHue={hue} />
					<TokenEditor bind:token={theme.textMuted} name="text-muted" pageHue={hue} />
					<TokenEditor bind:token={theme.overlay} name="overlay" pageHue={hue} />
				</GroupCard>
				<GroupCard title="Accent" icon="paintbrush" bind:open={open.accent}>
					{#snippet summary()}
						{@render swatches(["accent-color", "on-accent-color"])}
						{tokenSummary(theme.accent)}
					{/snippet}
					<TokenEditor bind:token={theme.accent} name="accent-color" pageHue={hue} />
					<TokenEditor bind:token={theme.onAccent} name="on-accent-color" pageHue={hue} />
				</GroupCard>
				<GroupCard title="Status" icon="circle-check" bind:open={open.status}>
					{#snippet summary()}
						{@render swatches(["success", "error"])}
						{unlinked === 0 ? "linked to accent" : `${unlinked} unlinked`}
					{/snippet}
					<p class="text-caption text-text-muted">
						Linked colors take L and C from accent (on- colors from on-accent) with their own hue.
					</p>
					<StatusGroup bind:theme {palette} pageHue={hue} />
				</GroupCard>
				<GroupCard title="Aliases" icon="link" bind:open={open.aliases}>
					{#snippet summary()}
						{ALIAS_NAMES.length - customAliases} mapped{customAliases
							? ` · ${customAliases} custom`
							: ""}
					{/snippet}
					<AliasesGroup bind:theme {palette} pageHue={hue} />
				</GroupCard>
				<GroupCard title="Radius" icon="square-round-corner" bind:open={open.radius}>
					{#snippet summary()}
						<span class="hidden min-[900px]:inline">{Object.values(radii).join(" · ")} px</span>
						<span class="min-[900px]:hidden">{radii.xs}–{radii.xl} px</span>
					{/snippet}
					<RadiusGroup bind:radius={theme.radius} />
				</GroupCard>
				<GroupCard title="Motion" icon="activity" bind:open={open.motion}>
					{#snippet summary()}
						{@const d = theme.motion.durations}
						<span class="hidden min-[900px]:inline">2 curves · {d.fast}/{d.base}/{d.slow} ms</span>
						<span class="min-[900px]:hidden">2 curves</span>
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
							Preview can't render: {(error as Error).message}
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
				<Dialog.Title>Import JSON</Dialog.Title>
				<Dialog.Description
					>Paste a theme exported with Copy JSON. It replaces the draft.</Dialog.Description
				>
			</Dialog.Header>
			<div class="flex flex-col gap-2">
				<Textarea
					bind:value={importText}
					aria-label="Theme JSON"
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
				<Button variant="secondary" onclick={() => (importOpen = false)}>Cancel</Button>
				<Button type="submit" disabled={importText.trim() === ""}>Import</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
