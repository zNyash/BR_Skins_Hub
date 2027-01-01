<script lang="ts" module>
	import type { PlayerTheme } from "$lib/theme/model";

	/** What the panel edits. `chroma` is null where there's no intensity (the dashboard). */
	export type PanelState = { theme: PlayerTheme; hue: number; chroma: number | null };
</script>

<script lang="ts">
	import type { Snippet } from "svelte";
	import { MediaQuery } from "svelte/reactivity";
	import { t } from "$lib/i18n/t.svelte";
	import { fmtC } from "$lib/theme/color";
	import { contrastReport } from "$lib/theme/contrast";
	import {
		ALIAS_NAMES,
		LAYER_NAMES,
		PALETTE_NAMES,
		STATUS_NAMES,
		type AliasName,
		type Color,
		type LayerName,
		type StatusName
	} from "$lib/theme/model";
	import {
		backToCurve,
		colorOf,
		isByHand,
		isScaled,
		nameOf,
		pathOfPalette,
		setLayersByHand,
		withColor,
		withMatchAccent,
		type ColorPath
	} from "$lib/theme/paths";
	import { intensityEffect } from "$lib/theme/player-theme";
	import { resolvePalette, swatchCss } from "$lib/theme/resolve";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { autoUpdate, computePosition, offset, shift, size } from "@floating-ui/dom";
	import { Portal } from "bits-ui";
	import { Slider } from "@brskins/ui/primitives/slider";
	import { cn } from "@brskins/ui/utils";
	import ColorPicker from "./color-picker.svelte";
	import ColorRow from "./color-row.svelte";
	import CurvePane from "./curve-pane.svelte";
	import Segmented from "./segmented.svelte";
	import { MAX_INTENSITY } from "$convex/lib/intensity";

	let {
		value,
		onchange,
		onsettle,
		onundo,
		onredo,
		extra,
		actions,
		class: className
	}: {
		value: PanelState;
		/** Every change. Changes with the same group, until `onsettle`, are one undo step. */
		onchange: (next: PanelState, group?: string) => void;
		onsettle: () => void;
		onundo: () => void;
		onredo: () => void;
		/** More sections after Advanced (the dashboard's Radius and Motion). */
		extra?: Snippet;
		/** The footer's buttons, after the readability badge. */
		actions: Snippet;
		class?: string;
	} = $props();

	// A plain copy: the owner's draft can be reactive state, which the theme helpers can't clone.
	const theme = $derived($state.snapshot(value.theme) as PlayerTheme);
	const pageHue = $derived(value.hue);
	const palette = $derived(resolvePalette(theme));
	const contrast = $derived(contrastReport(theme, pageHue));
	const failing = $derived(contrast.filter((row) => !row.pass));
	const byHand = $derived(isByHand(theme));
	const wide = new MediaQuery("min-width: 900px");

	const setTheme = (next: PlayerTheme, group?: string) =>
		onchange({ ...value, theme: next }, group);
	function settle() {
		onsettle();
	}

	// -- The floating spot: one picker, the curve editor or the readability list.

	type Pane =
		{ kind: "color"; path: ColorPath; before: Color } | { kind: "curve" } | { kind: "contrast" };
	let pane = $state<Pane | null>(null);
	let anchor = $state<HTMLElement | null>(null);
	let root = $state<HTMLElement>();

	// Desktop: the pane floats beside its row, positioned by Floating UI. It opens from the row's top
	// going down and slides up only as far as it must to stay on screen (no flipping to the row's
	// bottom), capped to the screen's height. autoUpdate follows the row while the panel scrolls and
	// when the pane changes size.
	const EDGE = 8;
	function paneTitle(): string {
		if (pane?.kind === "color") return nameOf(pane.path);
		if (pane?.kind === "curve") return t("theme.panel.curve_title");
		return t("theme.panel.contrast_title");
	}
	const paneLabel = $derived(paneTitle());
	let floating = $state<HTMLElement | null>(null);
	$effect(() => {
		const row = anchor;
		const box = floating;
		if (!row || !box) return;
		return autoUpdate(row, box, () => {
			computePosition(row, box, {
				placement: "left-start",
				strategy: "fixed",
				middleware: [
					offset(12),
					shift({ padding: EDGE }),
					size({
						padding: EDGE,
						apply: ({ availableHeight }) => {
							box.style.maxHeight = `${Math.max(0, availableHeight)}px`;
						}
					})
				]
			}).then(({ x, y }) => {
				// left/top, not transform: the enter animation animates transform.
				box.style.left = `${Math.round(x)}px`;
				box.style.top = `${Math.round(y)}px`;
			});
		});
	});

	// Clicks outside close it, except in the panel, where they move it to another row. Escape too.
	$effect(() => {
		if (!pane || !wide.current) return;
		const onpointerdown = (event: PointerEvent) => {
			const target = event.target as Node;
			if (floating?.contains(target) || root?.contains(target)) return;
			close();
		};
		const onescape = (event: KeyboardEvent) => {
			if (event.key !== "Escape") return;
			event.stopPropagation();
			close();
		};
		document.addEventListener("pointerdown", onpointerdown, true);
		window.addEventListener("keydown", onescape, true);
		return () => {
			document.removeEventListener("pointerdown", onpointerdown, true);
			window.removeEventListener("keydown", onescape, true);
		};
	});

	function openPane(next: Pane, at: HTMLElement | null) {
		if (at) anchor = at;
		pane = next;
	}
	const openColor = (path: ColorPath, at: HTMLElement | null) =>
		openPane({ kind: "color", path, before: colorOf(theme, path) }, at);
	const close = () => (pane = null);

	const isOpen = (path: ColorPath) => pane?.kind === "color" && pane.path === path;

	function onColor(path: ColorPath, color: Color, phase: "move" | "end") {
		setTheme(withColor(theme, path, color), path);
		if (phase === "end") settle();
	}

	// Shortcuts work in the panel and the picker, but never inside a text field.
	function onkeydown(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey)) return;
		const target = event.target as HTMLElement;
		if (target.closest("input, textarea, [contenteditable]")) return;
		const key = event.key.toLowerCase();
		if (key === "z" && !event.shiftKey) onundo();
		else if ((key === "z" && event.shiftKey) || key === "y") onredo();
		else return;
		event.preventDefault();
	}

	// -- Rows.

	const short = (color: Color) => `L ${Number(color.l.toFixed(1))} · C ${fmtC(color.c)}`;

	const swatches = $derived(
		(
			[
				"crust",
				"surface",
				"layer-1",
				"layer-2",
				"layer-3",
				"layer-4",
				"layer-5",
				"text",
				"text-muted",
				"accent-color"
			] as const
		).map((name) => ({ name, color: palette[name] }))
	);

	const intensityNote = $derived(
		intensityEffect(theme) === "none"
			? t("theme.panel.intensity_none")
			: t("theme.panel.intensity_all")
	);

	const MODES = $derived([
		{ value: "curve" as const, label: t("theme.panel.curve") },
		{ value: "hand" as const, label: t("theme.panel.by_hand") }
	]);
	const setMode = (mode: "curve" | "hand") => {
		setTheme(setLayersByHand(theme, mode === "hand"));
		settle();
	};

	const hueSummary = $derived.by(() => {
		const { follow, h } = theme.layers.hue;
		if (!follow) return t("theme.panel.hue_exact", { hue: Math.round(h) });
		if (h === 0) return t("theme.panel.hue_page");
		return t("theme.panel.hue_offset", { offset: `${h > 0 ? "+" : ""}${Math.round(h)}°` });
	});
	const chromaSummary = $derived(
		{ follow: t("theme.follows_l"), series: t("theme.curve"), fixed: t("theme.fixed") }[
			theme.layers.chroma.kind
		]
	);

	const customAliases = $derived(ALIAS_NAMES.filter((n) => "custom" in theme.aliases[n]).length);
	let aliasesOpen = $state(false);

	function setAliasRef(name: AliasName, ref: (typeof PALETTE_NAMES)[number]) {
		setTheme({ ...theme, aliases: { ...theme.aliases, [name]: { ref } } });
		settle();
	}
</script>

{#snippet sectionTitle(text: string)}
	<h3 class="px-2 text-label tracking-wide text-text-muted uppercase">{text}</h3>
{/snippet}

{#snippet row(
	path: ColorPath,
	name: string,
	options: { value?: string; dot?: boolean; follow?: boolean } = {}
)}
	<ColorRow
		{name}
		color={colorOf(theme, path)}
		{pageHue}
		value={options.value ?? short(colorOf(theme, path))}
		selected={isOpen(path)}
		byHand={options.dot}
		showFollow={options.follow ?? true}
		onselect={(at) => (isOpen(path) ? close() : openColor(path, at))}
	/>
{/snippet}

{#snippet paneBody(current: Pane)}
	{#if current.kind === "color"}
		{@const path = current.path}
		{@const layer = path.startsWith("layer:") ? (path.slice(6) as LayerName) : null}
		{@const status = path.startsWith("status:") ? (path.slice(7) as StatusName) : null}
		<ColorPicker
			name={nameOf(path)}
			value={colorOf(theme, path)}
			before={current.before}
			{pageHue}
			scaled={isScaled(path)}
			swatches={swatches.filter(
				(s) => `layer:${s.name}` !== path && pathOfPalette(s.name) !== path
			)}
			onchange={(color, phase) => onColor(path, color, phase)}
			onclose={close}
			matchAccent={status
				? {
						on: theme.status[status].matchAccent,
						onchange: (on) => {
							setTheme(withMatchAccent(theme, status, on));
							settle();
						}
					}
				: undefined}
			backToCurve={layer && !byHand && theme.layers.overrides[layer]
				? () => {
						setTheme(backToCurve(theme, layer));
						settle();
					}
				: undefined}
		/>
	{:else if current.kind === "curve"}
		<CurvePane
			{theme}
			{pageHue}
			onchange={(next, end) => {
				setTheme(next, "curve");
				if (end) settle();
			}}
			onclose={close}
		/>
	{:else}
		<div class="flex w-full flex-col gap-2">
			<div class="flex items-center gap-2">
				<span class="min-w-0 flex-1 text-body-strong">{t("theme.panel.contrast_title")}</span>
				<Button
					variant="ghost"
					size="icon"
					class="size-8"
					aria-label={t("common.close")}
					onclick={close}
				>
					<Icon name="x" class="size-4" />
				</Button>
			</div>
			<span class="text-caption text-text-muted tabular-nums">
				{t("theme.contrast_pass", {
					pass: contrast.length - failing.length,
					total: contrast.length
				})}
			</span>
			<p class="text-caption text-text-muted">{t("theme.contrast_hint")}</p>
			<ul class="flex flex-col gap-1">
				{#each failing as pair (pair.text + pair.bg)}
					<li>
						<button
							type="button"
							class="flex min-h-9 w-full items-center gap-2 rounded-sm px-2 text-left text-caption hover:bg-layer-3 focus-visible:outline-2 focus-visible:outline-accent-color"
							onclick={() => openColor(pathOfPalette(pair.text), null)}
						>
							<span
								class="grid size-6 shrink-0 place-items-center rounded-xs text-caption font-medium"
								style:background={swatchCss(palette[pair.bg], pageHue)}
								style:color={swatchCss(palette[pair.text], pageHue)}>Aa</span
							>
							<span class="min-w-0 flex-1"
								>{t("theme.contrast_pair", { text: pair.text, bg: pair.bg })}</span
							>
							<span class="text-text-muted tabular-nums">
								{t("theme.contrast_needs", { lc: String(pair.lc), min: String(pair.min) })}
							</span>
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
{/snippet}

<!-- Listens for the undo shortcuts only. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div bind:this={root} class={cn("flex min-h-0 flex-1 flex-col", className)} {onkeydown}>
	{#if pane && !wide.current}
		<!-- Phones: the drawer drills into the picker as its own screen. -->
		<div class="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain p-4">
			<Button variant="ghost" size="sm" class="h-11 self-start" onclick={close}>
				<Icon name="arrow-left" class="size-4" />
				{t("theme.panel.back")}
			</Button>
			{@render paneBody(pane)}
		</div>
	{:else}
		<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4">
			<section class="flex flex-col gap-2">
				{@render sectionTitle(t("theme.panel.page_color"))}
				<div class="flex flex-col gap-2 px-2">
					<HuePicker
						label={t("common.hue")}
						hueLabel={t("common.hue")}
						hueValueLabel={t("common.hue_value")}
						value={pageHue}
						onPreview={(hue) => onchange({ ...value, hue }, "hue")}
						onSlide={(hue) => onchange({ ...value, hue }, "hue")}
						onPick={(hue) => {
							onchange({ ...value, hue }, "hue");
							settle();
						}}
					/>
				</div>
				{#if value.chroma !== null}
					<div class="flex flex-col gap-2 px-2 pt-2">
						<div class="flex items-center justify-between">
							<span class="text-label">{t("theme.panel.intensity")}</span>
							<span class="text-caption text-text-muted tabular-nums"
								>{Math.round(value.chroma * 100)}%</span
							>
						</div>
						<!-- mb-5 keeps room for the "default" mark under the track. -->
						<div class="relative mb-5">
							<Slider
								type="single"
								min={0}
								max={MAX_INTENSITY}
								step={0.05}
								value={value.chroma}
								thumbLabel={t("theme.panel.intensity")}
								onValueChange={(chroma: number) =>
									chroma !== value.chroma && onchange({ ...value, chroma }, "chroma")}
								onValueCommit={() => settle()}
							/>
							<!-- The thumb stays inside the track, so value v sits at 8px (half the thumb) plus
							     v/max of the rest. -->
							<span
								class="pointer-events-none absolute top-full flex -translate-x-1/2 flex-col items-center text-caption text-text-muted"
								style:left="calc(8px + (100% - 16px) * {1 / MAX_INTENSITY})"
								aria-hidden="true"
							>
								<span class="h-1 w-px bg-text-muted"></span>
								{t("theme.panel.intensity_default")}
							</span>
						</div>
						<p class="text-caption text-text-muted">{intensityNote}</p>
					</div>
				{/if}
			</section>

			<section class="flex flex-col gap-2">
				{@render sectionTitle(t("theme.panel.layers"))}
				<Segmented
					label={t("theme.panel.layers_mode")}
					options={MODES}
					value={byHand ? "hand" : "curve"}
					onchange={setMode}
				/>
				{#if !byHand}
					<button
						type="button"
						aria-expanded={pane?.kind === "curve"}
						class={cn(
							"flex flex-col items-start gap-1 rounded-md p-2 text-left focus-visible:outline-2 focus-visible:outline-accent-color",
							pane?.kind === "curve" ? "bg-layer-3" : "bg-layer-2 hover:bg-layer-3"
						)}
						onclick={(event) =>
							pane?.kind === "curve" ? close() : openPane({ kind: "curve" }, event.currentTarget)}
					>
						<span class="flex h-3 w-full gap-1" aria-hidden="true">
							{#each LAYER_NAMES as name (name)}
								<span class="flex-1 rounded-xs" style:background={swatchCss(palette[name], pageHue)}
								></span>
							{/each}
						</span>
						<span class="text-body-strong tabular-nums">
							{t("theme.panel.curve_summary", {
								from: Math.round(palette.crust.l),
								to: Math.round(palette["layer-5"].l)
							})}
						</span>
						<span class="text-caption text-text-muted">{chromaSummary} · {hueSummary}</span>
					</button>
				{/if}
				<div class="flex flex-col">
					{#each LAYER_NAMES as name (name)}
						{@render row(`layer:${name}`, name, {
							dot: !byHand && theme.layers.overrides[name] !== undefined
						})}
					{/each}
				</div>
			</section>

			<section class="flex flex-col gap-2">
				{@render sectionTitle(t("theme.panel.text_accent"))}
				<div class="flex flex-col">
					{@render row("text", "text")}
					{@render row("textMuted", "text-muted")}
					{@render row("accent", "accent-color")}
					{@render row("onAccent", "on-accent-color")}
				</div>
			</section>

			<section class="flex flex-col gap-2">
				{@render sectionTitle(t("theme.panel.status"))}
				<div class="flex flex-col">
					{#each STATUS_NAMES as name (name)}
						{@const entry = theme.status[name]}
						{@render row(`status:${name}`, name, {
							value: entry.matchAccent ? t("theme.panel.matches_accent") : undefined,
							follow: false
						})}
						{#if name !== "destructive" && !entry.matchAccent}
							{@render row(`statusOn:${name}`, `on-${name}`)}
						{/if}
					{/each}
				</div>
			</section>

			<section class="flex flex-col gap-2">
				{@render sectionTitle(t("theme.panel.overlay"))}
				{@render row("overlay", "overlay")}
			</section>

			<section class="flex flex-col gap-2">
				<button
					type="button"
					aria-expanded={aliasesOpen}
					class="flex min-h-9 items-center gap-2 rounded-sm px-2 text-left hover:bg-layer-2 focus-visible:outline-2 focus-visible:outline-accent-color"
					onclick={() => (aliasesOpen = !aliasesOpen)}
				>
					<span class="flex-1 text-label tracking-wide text-text-muted uppercase"
						>{t("theme.panel.aliases")}</span
					>
					<span class="text-caption text-text-muted">
						{customAliases
							? t("theme.mapped_custom", {
									count: ALIAS_NAMES.length - customAliases,
									custom: customAliases
								})
							: t("theme.mapped", { count: ALIAS_NAMES.length })}
					</span>
					<Icon
						name="chevron-down"
						class={cn("size-4 text-text-muted", aliasesOpen && "rotate-180")}
					/>
				</button>
				{#if aliasesOpen}
					<div class="flex flex-col">
						{#each ALIAS_NAMES as name (name)}
							{@const alias = theme.aliases[name]}
							<ColorRow
								{name}
								color={colorOf(theme, `alias:${name}`)}
								{pageHue}
								value=""
								showFollow={false}
								selected={isOpen(`alias:${name}`)}
								onselect={(at) =>
									isOpen(`alias:${name}`) ? close() : openColor(`alias:${name}`, at)}
							>
								{#snippet trailing()}
									<DropdownMenu.Root>
										<DropdownMenu.Trigger>
											{#snippet child({ props })}
												<Button
													{...props}
													variant="ghost"
													size="sm"
													class="h-8 shrink-0 px-2 text-caption text-text-muted"
													aria-label={`${t("theme.panel.alias_ref")}: ${"ref" in alias ? alias.ref : t("theme.custom")}`}
												>
													{"ref" in alias ? alias.ref : t("theme.custom")}
													<Icon name="chevron-down" class="size-3.5" />
												</Button>
											{/snippet}
										</DropdownMenu.Trigger>
										<DropdownMenu.Content align="end" class="max-h-72 overflow-y-auto">
											{#each PALETTE_NAMES as ref (ref)}
												<DropdownMenu.Item onSelect={() => setAliasRef(name, ref)}>
													<span
														class="size-3.5 rounded-xs"
														style:background={swatchCss(palette[ref], pageHue)}
													></span>
													{ref}
												</DropdownMenu.Item>
											{/each}
										</DropdownMenu.Content>
									</DropdownMenu.Root>
								{/snippet}
							</ColorRow>
						{/each}
					</div>
				{/if}
			</section>

			{@render extra?.()}
		</div>
	{/if}

	<footer class="flex items-center gap-2 border-t border-layer-2 px-4 py-3">
		{#if failing.length}
			<Button
				variant="ghost"
				size="sm"
				class="h-9 text-warning"
				aria-expanded={pane?.kind === "contrast"}
				onclick={(event) =>
					pane?.kind === "contrast" ? close() : openPane({ kind: "contrast" }, event.currentTarget)}
			>
				<Icon name="triangle-alert" class="size-4" />
				{t("theme.panel.hard_to_read", { count: failing.length })}
			</Button>
		{/if}
		<div class="ml-auto flex gap-2">{@render actions()}</div>
	</footer>
</div>

{#if wide.current && pane}
	<Portal>
		<div
			bind:this={floating}
			role="dialog"
			aria-label={paneLabel}
			tabindex="-1"
			class={cn(
				"fixed z-50 flex animate-in flex-col gap-3 overflow-y-auto rounded-lg bg-layer-2 p-3 text-body text-text shadow-float transition-none fade-in-0",
				pane.kind === "curve" ? "w-80" : "w-72"
			)}
			{onkeydown}
		>
			{#if pane.kind === "color"}
				{@render paneBody(pane)}
			{:else}
				<!-- The curve editor and the readability list are built for the layer-1 drawer. Here they
				     sit on the layer-2 popover, so everything inside moves one layer up. The first box keeps
				     the real values: a variable defined from another one on the same element would read the
				     moved value. -->
				<div
					class="contents"
					style="--up-2: var(--layer-3); --up-3: var(--layer-4); --up-4: var(--layer-5)"
				>
					<div
						class="contents"
						style="--layer-2: var(--up-2); --layer-3: var(--up-3); --layer-4: var(--up-4)"
					>
						{@render paneBody(pane)}
					</div>
				</div>
			{/if}
		</div>
	</Portal>
{/if}
