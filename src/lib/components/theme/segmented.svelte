<script lang="ts" generics="T extends string">
	import { cn } from "@brskins/ui/utils";
	import * as ToggleGroup from "@brskins/ui/primitives/toggle-group";

	let {
		value,
		options,
		label,
		onchange,
		class: className
	}: {
		value: T;
		options: readonly { value: T; label: string; short?: string }[];
		label: string;
		onchange: (value: T) => void;
		class?: string;
	} = $props();
</script>

<!-- Read through a getter so clicking the pressed item (which bits-ui turns into "") keeps it pressed. -->
<ToggleGroup.Root
	type="single"
	aria-label={label}
	bind:value={() => value, (next: string) => next && next !== value && onchange(next as T)}
	spacing={1}
	class={cn("flex w-full gap-1 rounded-md bg-layer-2 p-1", className)}
>
	{#each options as option (option.value)}
		<ToggleGroup.Item
			value={option.value}
			class="h-auto min-h-9 min-w-0 flex-1 rounded-sm px-2 py-1 text-caption leading-tight font-medium whitespace-normal text-text-muted hover:bg-layer-3 hover:text-text focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-accent-color data-[state=on]:bg-layer-4 data-[state=on]:text-text min-[900px]:min-h-7"
		>
			{#if option.short}
				<span class="min-[900px]:hidden">{option.short}</span>
				<span class="hidden min-[900px]:inline">{option.label}</span>
			{:else}
				{option.label}
			{/if}
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
