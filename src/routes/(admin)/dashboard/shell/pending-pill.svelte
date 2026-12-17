<script lang="ts">
	import { cn } from "@brskins/ui/utils";

	// Waiting work (pending requests): a soft pill with the number, or a ringed dot on an icon.
	let {
		count,
		dot = false,
		class: className = ""
	}: { count: number; dot?: boolean; class?: string } = $props();
</script>

{#if count > 0}
	{#if dot}
		<span
			class={cn(
				"absolute -top-1 -right-1 size-[7px] rounded-full bg-accent-color ring-2 ring-layer-1",
				className
			)}
		></span>
	{:else}
		<span
			class={cn(
				"flex h-5 min-w-5 items-center justify-center rounded-full bg-accent-color/18 px-1.5 text-caption font-semibold text-accent-color tabular-nums",
				className
			)}>{count}</span
		>
	{/if}
{/if}
