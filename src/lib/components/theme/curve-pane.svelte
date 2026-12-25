<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { CHROMA_RANGE, LAYER_NAMES, LIGHTNESS_RANGE, type PlayerTheme } from "$lib/theme/model";
	import { resolvePalette } from "$lib/theme/resolve";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Switch } from "@brskins/ui/primitives/switch";
	import NumberInput from "./number-input.svelte";
	import Segmented from "./segmented.svelte";
	import SeriesEditor from "./series-editor.svelte";

	let {
		theme,
		pageHue,
		onchange,
		onclose
	}: {
		theme: PlayerTheme;
		pageHue: number;
		/** Every edit, with `end` once a drag or a field is done. */
		onchange: (next: PlayerTheme, end: boolean) => void;
		onclose: () => void;
	} = $props();

	// Edits go to a copy, so the owner's history gets whole snapshots. The copy is reset below.
	// svelte-ignore state_referenced_locally
	// eslint-disable-next-line svelte/prefer-writable-derived -- the editors mutate it deeply through bind:, which a derived wouldn't track
	let draft = $state(structuredClone($state.snapshot(theme)));
	$effect.pre(() => {
		draft = structuredClone($state.snapshot(theme));
	});
	let lastSent = "";
	$effect(() => {
		const json = JSON.stringify(draft);
		if (json === JSON.stringify(theme) || json === lastSent) return;
		lastSent = json;
		onchange($state.snapshot(draft) as PlayerTheme, false);
	});

	const CHROMA_OPTIONS = $derived([
		{ value: "follow" as const, label: t("theme.follows_l"), short: t("theme.follows_l_short") },
		{ value: "series" as const, label: t("theme.curve") },
		{ value: "fixed" as const, label: t("theme.fixed") }
	]);

	// Each mode starts from today's resolved chroma, so switching keeps the staircase's look.
	function setChromaMode(kind: "follow" | "series" | "fixed") {
		const palette = resolvePalette(draft);
		const c = (name: (typeof LAYER_NAMES)[number]) => palette[name].c;
		const { layers } = draft;
		if (kind === "series") {
			layers.chroma = {
				kind,
				series: {
					from: c("crust"),
					to: c("layer-5"),
					curve: [...layers.l.curve],
					round: 0.001,
					pins: {}
				}
			};
		} else if (kind === "fixed") {
			layers.chroma = { kind, c: c("layer-3") };
		} else {
			const l = palette["layer-5"].l;
			layers.chroma = { kind, factor: l > 0 ? Number((c("layer-5") / l).toFixed(5)) : 0.001 };
		}
	}

	// Switching keeps the look: the hue becomes an offset from the page hue, or plain degrees.
	function setHueFollow(follow: boolean) {
		const { hue } = draft.layers;
		if (follow === hue.follow) return;
		const abs = (((follow ? hue.h : hue.h + pageHue) % 360) + 360) % 360;
		draft.layers.hue = follow
			? { follow, h: Math.round(((((abs - pageHue) % 360) + 540) % 360) - 180) }
			: { follow, h: Math.round(abs) };
	}
</script>

<!-- Fields and drags settle on pointer up or blur; that closes the history step. -->
<!-- Listens for the end of a drag only. -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="flex w-full flex-col gap-4"
	onpointerup={() => onchange($state.snapshot(draft) as PlayerTheme, true)}
	onfocusout={() => onchange($state.snapshot(draft) as PlayerTheme, true)}
>
	<div class="flex items-center gap-2">
		<span class="min-w-0 flex-1 truncate text-body-strong">{t("theme.panel.curve_title")}</span>
		<Button
			variant="ghost"
			size="icon"
			class="size-8"
			aria-label={t("common.close")}
			onclick={onclose}
		>
			<Icon name="x" class="size-4" />
		</Button>
	</div>

	<SeriesEditor
		bind:series={draft.layers.l}
		names={LAYER_NAMES}
		unit="%"
		range={LIGHTNESS_RANGE}
		label={t("theme.lightness")}
	/>

	<div class="flex flex-col gap-2 border-t border-layer-2 pt-4">
		<span class="text-body-strong">{t("theme.chroma")}</span>
		<Segmented
			label={t("theme.chroma_mode")}
			options={CHROMA_OPTIONS}
			value={draft.layers.chroma.kind}
			onchange={setChromaMode}
		/>
		{#if draft.layers.chroma.kind === "follow"}
			<label class="flex items-center gap-2 text-caption text-text-muted">
				L ×
				<NumberInput
					bind:value={draft.layers.chroma.factor}
					label={t("theme.chroma_factor")}
					min={0}
					max={0.01}
					step={0.0001}
					class="w-24"
				/>
			</label>
		{:else if draft.layers.chroma.kind === "fixed"}
			<label class="flex items-center gap-2 text-caption text-text-muted">
				C
				<NumberInput
					bind:value={draft.layers.chroma.c}
					label={t("theme.layer_chroma")}
					min={0}
					max={CHROMA_RANGE[1]}
					step={0.001}
					class="w-20"
				/>
			</label>
		{:else}
			<SeriesEditor
				bind:series={draft.layers.chroma.series}
				names={LAYER_NAMES}
				range={CHROMA_RANGE}
				label={t("theme.chroma_curve")}
				showLabel={false}
			/>
		{/if}
	</div>

	<div class="flex flex-col gap-2 border-t border-layer-2 pt-4">
		<label class="flex items-center justify-between gap-3">
			<span class="text-body-strong">{t("theme.panel.layers_follow")}</span>
			<Switch checked={draft.layers.hue.follow} onCheckedChange={setHueFollow} />
		</label>
		<label class="flex items-center gap-2 text-caption text-text-muted">
			{draft.layers.hue.follow ? t("theme.offset") : t("common.hue")}
			<NumberInput
				bind:value={draft.layers.hue.h}
				label={t("theme.layer_hue")}
				min={draft.layers.hue.follow ? -180 : 0}
				max={draft.layers.hue.follow ? 180 : 360}
				wrap
			/>
			°
		</label>
	</div>
</div>
