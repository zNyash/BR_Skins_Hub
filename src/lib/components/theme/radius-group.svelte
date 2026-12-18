<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { sampleSeries } from "$lib/theme/bezier";
	import { RADIUS_RANGE, RADIUS_STEPS, type RadiusStep, type Series } from "$lib/theme/model";
	import NumberInput from "./number-input.svelte";
	import SeriesEditor from "./series-editor.svelte";

	let { radius = $bindable() }: { radius: Series } = $props();

	const values = $derived(sampleSeries(radius, RADIUS_STEPS, RADIUS_RANGE));

	function togglePin(step: RadiusStep) {
		if (radius.pins[step] !== undefined) delete radius.pins[step];
		else radius.pins[step] = values[step];
	}
</script>

<SeriesEditor
	bind:series={radius}
	names={RADIUS_STEPS}
	unit="px"
	range={RADIUS_RANGE}
	label={t("dashboard.theme.scale")}
/>

<div class="grid grid-cols-5 gap-2">
	{#each RADIUS_STEPS as step (step)}
		{@const pinned = radius.pins[step] !== undefined}
		<div
			class={cn(
				"flex min-w-0 flex-col items-center gap-2 rounded-sm py-2",
				pinned && "shadow-[inset_0_0_0_1px_var(--layer-3)]"
			)}
		>
			<span class="size-10 bg-layer-4" style:border-radius="{values[step]}px"></span>
			<span class="text-caption text-text">{step}</span>
			{#if pinned}
				<NumberInput
					bind:value={() => radius.pins[step]!, (v) => (radius.pins[step] = v)}
					label={t("dashboard.theme.radius_px", { step })}
					min={RADIUS_RANGE[0]}
					max={RADIUS_RANGE[1]}
					class="w-full max-w-14"
				/>
			{:else}
				<span class="text-caption text-text-muted tabular-nums">{values[step]}px</span>
			{/if}
			<Button
				variant="ghost"
				size="icon"
				class={cn("min-[900px]:size-8", pinned && "text-accent-color hover:text-accent-color")}
				aria-label={t("dashboard.theme.pin", { name: step })}
				aria-pressed={pinned}
				onclick={() => togglePin(step)}
			>
				<Icon name={pinned ? "pin-off" : "pin"} class="size-4" />
			</Button>
		</div>
	{/each}
</div>
