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
	<InputGroup.Input bind:value class={inputClass} {...props} />
	{#if unit}
		<InputGroup.Addon align="inline-end" class="py-0 pr-3 text-caption">{unit}</InputGroup.Addon>
	{/if}
</InputGroup.Root>
