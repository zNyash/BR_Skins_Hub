<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { fmtC } from "$lib/theme/color";
	import {
		CHROMA_RANGE,
		LAYER_NAMES,
		LIGHTNESS_RANGE,
		type LayerName,
		type PaletteName,
		type Theme,
		type Token
	} from "$lib/theme/model";
	import { swatchCss, tokenAt } from "$lib/theme/resolve";
	import HueSourceControl from "./hue-source-control.svelte";
	import NumberInput from "./number-input.svelte";
	import Segmented from "./segmented.svelte";
	import SeriesEditor from "./series-editor.svelte";
	import TokenEditor from "./token-editor.svelte";

	let {
		theme = $bindable(),
		palette,
		pageHue
	}: { theme: Theme; palette: Record<PaletteName, Token>; pageHue: number } = $props();

	const CHROMA_OPTIONS = $derived([
		{
			value: "follow" as const,
			label: t("dashboard.theme.follows_l"),
			short: t("dashboard.theme.follows_l_short")
		},
		{ value: "series" as const, label: t("dashboard.theme.curve") },
		{ value: "fixed" as const, label: t("dashboard.theme.fixed") }
	]);

	const cAt = (name: LayerName) => tokenAt(palette[name], pageHue).c;
	const lAt = (name: LayerName) => tokenAt(palette[name], pageHue).l;

	// Each mode starts from today's resolved chroma, so switching keeps the staircase's look.
	function setChromaMode(kind: "follow" | "series" | "fixed") {
		const { layers } = theme;
		if (kind === "series") {
			const curve = [...layers.l.curve] as typeof layers.l.curve;
			layers.chroma = {
				kind,
				series: { from: cAt("crust"), to: cAt("layer-5"), curve, round: 0.001, pins: {} }
			};
		} else if (kind === "fixed") {
			layers.chroma = { kind, c: cAt("layer-3") };
		} else {
			const l = lAt("layer-5");
			layers.chroma = { kind, factor: l > 0 ? Number((cAt("layer-5") / l).toFixed(5)) : 0.001 };
		}
	}

	function togglePin(name: LayerName) {
		const { overrides } = theme.layers;
		if (overrides[name]) delete overrides[name];
		else overrides[name] = $state.snapshot(palette[name]);
	}
</script>

<SeriesEditor
	bind:series={theme.layers.l}
	names={LAYER_NAMES}
	unit="%"
	range={LIGHTNESS_RANGE}
	label={t("dashboard.theme.lightness")}
/>

<div class="flex flex-col gap-2">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-body-strong">{t("dashboard.theme.chroma")}</span>
		{#if theme.layers.chroma.kind === "follow"}
			<label class="flex items-center gap-2 text-caption text-text-muted">
				L ×
				<NumberInput
					bind:value={theme.layers.chroma.factor}
					label={t("dashboard.theme.chroma_factor")}
					min={0}
					max={0.01}
					step={0.0001}
					class="w-24"
				/>
			</label>
		{:else if theme.layers.chroma.kind === "fixed"}
			<label class="flex items-center gap-2 text-caption text-text-muted">
				C
				<NumberInput
					bind:value={theme.layers.chroma.c}
					label={t("dashboard.theme.layer_chroma")}
					min={0}
					max={CHROMA_RANGE[1]}
					step={0.001}
					class="w-20"
				/>
			</label>
		{/if}
	</div>
	<Segmented
		label={t("dashboard.theme.chroma_mode")}
		options={CHROMA_OPTIONS}
		value={theme.layers.chroma.kind}
		onchange={setChromaMode}
	/>
	{#if theme.layers.chroma.kind === "series"}
		<SeriesEditor
			bind:series={theme.layers.chroma.series}
			names={LAYER_NAMES}
			range={CHROMA_RANGE}
			label={t("dashboard.theme.chroma_curve")}
		/>
	{/if}
</div>

<div class="flex flex-col gap-2">
	<span class="text-body-strong">{t("common.hue")}</span>
	<HueSourceControl
		bind:value={theme.layers.hue}
		{pageHue}
		label={t("dashboard.theme.layer_hue")}
	/>
</div>

<div class="flex flex-col gap-1">
	<span class="pb-1 text-body-strong">{t("dashboard.theme.steps")}</span>
	{#each LAYER_NAMES as name (name)}
		{@const token = palette[name]}
		{@const pinned = theme.layers.overrides[name] !== undefined}
		{@const at = tokenAt(token, pageHue)}
		<div
			class={cn(
				"flex flex-col gap-2 rounded-sm",
				pinned && "p-2 shadow-[inset_0_0_0_1px_var(--layer-3)]"
			)}
		>
			<div class={cn("flex min-h-11 items-center gap-3 min-[900px]:min-h-10", !pinned && "px-2")}>
				<span
					class="size-6 shrink-0 rounded-sm shadow-[inset_0_0_0_1px_var(--layer-3)]"
					style:background={swatchCss(token, pageHue)}
				></span>
				<span class="flex min-w-0 flex-1 items-center gap-2 whitespace-nowrap">
					{name}
					{#if pinned}
						<span class="rounded-xs bg-layer-4 px-2 text-caption font-medium text-accent-color">
							{t("dashboard.theme.pinned")}
						</span>
					{/if}
				</span>
				<span class="text-caption text-text-muted tabular-nums">
					L {Number(at.l.toFixed(1))} · C {fmtC(at.c)}
				</span>
				<Button
					variant="ghost"
					size="icon"
					class={cn("min-[900px]:size-8", pinned && "text-accent-color hover:text-accent-color")}
					aria-label={t("dashboard.theme.pin", { name })}
					aria-pressed={pinned}
					onclick={() => togglePin(name)}
				>
					<Icon name={pinned ? "pin-off" : "pin"} class="size-4" />
				</Button>
			</div>
			{#if pinned}
				<TokenEditor
					bind:token={
						() => theme.layers.overrides[name]!, (next) => (theme.layers.overrides[name] = next)
					}
					{name}
					{pageHue}
					showName={false}
				/>
			{/if}
		</div>
	{/each}
</div>
