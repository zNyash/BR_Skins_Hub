<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "@brskins/ui/utils";
	import { Card } from "@brskins/ui/card";
	import { Badge } from "@brskins/ui/primitives/badge";

	let {
		title,
		caption,
		icon,
		image,
		mainInput = false,
		badge,
		class: className = "",
		children
	}: {
		title: string;
		caption?: string;
		icon: string;
		image?: string;
		mainInput?: boolean;
		badge?: Snippet;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<Card {title} {caption} {icon} {image} class={cn("@container min-w-0", className)}>
	{#snippet trailing()}
		<!-- Wraps on narrow cards, where the badges don't fit next to the title. -->
		<div class="flex flex-wrap items-center justify-end gap-2">
			{#if mainInput}
				<Badge variant="accent">Main input</Badge>
			{/if}
			{@render badge?.()}
		</div>
	{/snippet}
	{@render children()}
</Card>
