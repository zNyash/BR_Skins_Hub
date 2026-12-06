<script lang="ts">
	import { CurveEditor } from "@brskins/ui/curve-editor";
	import { Button } from "@brskins/ui/primitives/button";
	import type { Series } from "../model";
	import NumberInput from "./number-input.svelte";

	let {
		series = $bindable(),
		names,
		unit,
		range,
		label
	}: {
		series: Series;
		names: readonly string[];
		unit?: "%" | "px";
		range: [number, number];
		label: string;
	} = $props();

	const samples = $derived(names.map((_, i) => i / Math.max(names.length - 1, 1)));
	const suffix = $derived(unit ? ` (${unit})` : "");
	const step = $derived(range[1] <= 1 ? 0.001 : 1);
</script>

<div class="flex flex-col gap-2">
	<div class="flex flex-wrap items-center justify-between gap-2">
		<span class="text-body-strong">{label}</span>
		<span class="flex flex-wrap items-center gap-2 text-caption text-text-muted">
			<label class="flex items-center gap-2">
				from
				<NumberInput
					bind:value={series.from}
					label="{label} from{suffix}"
					min={range[0]}
					max={range[1]}
					{step}
				/>
			</label>
			<label class="flex items-center gap-2">
				to
				<NumberInput
					bind:value={series.to}
					label="{label} to{suffix}"
					min={range[0]}
					max={range[1]}
					{step}
				/>
			</label>
			<label class="flex items-center gap-2">
				round
				<NumberInput
					bind:value={series.round}
					label="{label} rounding step"
					min={step}
					max={range[1] - range[0]}
					{step}
				/>
			</label>
		</span>
	</div>
	<div class="flex flex-wrap items-end gap-3">
		<CurveEditor bind:value={series.curve} label="{label} curve" {samples} class="flex-wrap" />
		<Button
			variant="secondary"
			size="sm"
			class="h-11 min-[900px]:h-8"
			onclick={() => (series.curve = [0, 0, 1, 1])}
		>
			Linear
		</Button>
	</div>
</div>
