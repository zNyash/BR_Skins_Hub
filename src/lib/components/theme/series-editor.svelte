<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { CurveEditor } from "@brskins/ui/curve-editor";
	import { Button } from "@brskins/ui/primitives/button";
	import type { Series } from "$lib/theme/model";
	import NumberInput from "./number-input.svelte";

	let {
		series = $bindable(),
		names,
		unit,
		range,
		label,
		showLabel = true
	}: {
		series: Series;
		names: readonly string[];
		unit?: "%" | "px";
		range: [number, number];
		label: string;
		/** Off when a heading right above already names it. */
		showLabel?: boolean;
	} = $props();

	const samples = $derived(names.map((_, i) => i / Math.max(names.length - 1, 1)));
	const suffix = $derived(unit ? ` (${unit})` : "");
	const step = $derived(range[1] <= 1 ? 0.001 : 1);

	const FIELDS = $derived([
		{
			key: "from" as const,
			name: t("theme.from"),
			label: t("theme.from_label", { label, unit: suffix }),
			min: range[0],
			max: range[1]
		},
		{
			key: "to" as const,
			name: t("theme.to"),
			label: t("theme.to_label", { label, unit: suffix }),
			min: range[0],
			max: range[1]
		},
		{
			key: "round" as const,
			name: t("theme.round"),
			label: t("theme.round_label", { label }),
			min: step,
			max: range[1] - range[0]
		}
	]);

	// The handle numbers are secondary: four narrow fields beside Linear, so they drop the spinner.
	const BEZIER_FIELD =
		"h-11 w-auto min-w-0 flex-1 [appearance:textfield] min-[900px]:h-8 [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none";
</script>

<div class="flex flex-col gap-2">
	{#if showLabel}
		<span class="text-body-strong">{label}</span>
	{/if}
	<div class="grid grid-cols-3 gap-2">
		{#each FIELDS as field (field.key)}
			<label class="flex min-w-0 flex-col gap-1 text-caption text-text-muted">
				{field.name}
				<NumberInput
					bind:value={series[field.key]}
					label={field.label}
					min={field.min}
					max={field.max}
					{step}
					class="w-full"
				/>
			</label>
		{/each}
	</div>
	<CurveEditor
		bind:value={series.curve}
		label={t("theme.curve_label", { label })}
		startLabel={t("theme.start_handle")}
		endLabel={t("theme.end_handle")}
		{samples}
		aspect={1.75}
		class="flex-col items-stretch gap-2"
		plotClass="h-auto w-full"
		fieldsClass="flex gap-2"
		fieldClass={BEZIER_FIELD}
	>
		<Button
			variant="secondary"
			size="sm"
			class="h-11 shrink-0 px-3 min-[900px]:h-8"
			onclick={() => (series.curve = [0, 0, 1, 1])}
		>
			{t("theme.linear")}
		</Button>
	</CurveEditor>
</div>
