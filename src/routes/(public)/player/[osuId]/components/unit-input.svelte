<script lang="ts">
	import * as InputGroup from "@brskins/ui/primitives/input-group";
	import { cn } from "@brskins/ui/utils";
	import type { ComponentProps } from "svelte";

	// A setup editor's input with its unit inside the box, at the end ("mm", "Hz", "°").
	let {
		value = $bindable(),
		unit,
		class: className,
		inputClass,
		...props
	}: ComponentProps<typeof InputGroup.Input> & { unit?: string; inputClass?: string } = $props();
</script>

<InputGroup.Root class={cn("bg-layer-2", className)}>
	<InputGroup.Input bind:value class={cn("unit-input", inputClass)} {...props} />
	{#if unit}
		<InputGroup.Addon align="inline-end" class="py-0 pr-3 text-caption">{unit}</InputGroup.Addon>
	{/if}
</InputGroup.Root>

<style>
	/* No spinner arrows on number inputs (arrow keys and the wheel still step the value), so the
	   unit is the only thing at the end of the box; equal-width digits keep values aligned. */
	:global(.unit-input) {
		font-variant-numeric: tabular-nums;
		appearance: textfield;
	}
	:global(.unit-input)::-webkit-inner-spin-button,
	:global(.unit-input)::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
</style>
