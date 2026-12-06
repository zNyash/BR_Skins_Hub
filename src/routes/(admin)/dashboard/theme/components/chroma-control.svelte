<script lang="ts">
	import { CHROMA_RANGE, type Chroma } from "../model";
	import NumberInput from "./number-input.svelte";
	import Segmented from "./segmented.svelte";

	let {
		value = $bindable(),
		l = 50,
		label = "Chroma"
	}: { value: Chroma; l?: number; label?: string } = $props();

	const OPTIONS = [
		{ value: "follow", label: "Follows lightness", short: "Follows L" },
		{ value: "fixed", label: "Fixed" }
	] as const;

	// Each switch keeps the current C at this lightness, so the color doesn't jump.
	function change(kind: Chroma["kind"]) {
		if (kind === "fixed" && value.kind === "follow")
			value = { kind, c: Math.min(CHROMA_RANGE[1], Number((l * value.factor).toFixed(3))) };
		else if (kind === "follow" && value.kind === "fixed")
			value = { kind, factor: l > 0 ? Number((value.c / l).toFixed(5)) : 0.001 };
	}
</script>

<div class="flex flex-col gap-2">
	<Segmented {label} options={OPTIONS} value={value.kind} onchange={change} />
	<label class="flex items-center gap-2 text-caption text-text-muted">
		{#if value.kind === "follow"}
			C = L ×
			<NumberInput
				bind:value={value.factor}
				label="{label} factor"
				min={0}
				max={0.01}
				step={0.0001}
				class="w-24"
			/>
		{:else}
			C
			<NumberInput
				bind:value={value.c}
				label="{label} C"
				min={0}
				max={CHROMA_RANGE[1]}
				step={0.001}
				class="w-20"
			/>
		{/if}
	</label>
</div>
