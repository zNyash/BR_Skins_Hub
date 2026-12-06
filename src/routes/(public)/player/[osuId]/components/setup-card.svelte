<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "@brskins/ui/utils";
	import { Card } from "@brskins/ui/card";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { Button } from "@brskins/ui/primitives/button";

	let {
		title,
		caption,
		icon,
		image,
		mainInput = false,
		canEdit,
		onEdit,
		badge,
		class: className = "",
		children
	}: {
		title: string;
		caption?: string;
		icon: string;
		image?: string;
		mainInput?: boolean;
		canEdit: boolean;
		onEdit: () => void;
		badge?: Snippet;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<Card {title} {caption} {icon} {image} class={cn("@container min-w-0", className)}>
	{#snippet trailing()}
		<!-- Wraps on narrow cards, where the keyboard's two badges don't fit next to the title. -->
		<div class="flex flex-wrap items-center justify-end gap-2">
			{#if mainInput}
				<Badge variant="accent">Main input</Badge>
			{/if}
			{@render badge?.()}
			{#if canEdit}
				<Button
					variant="ghost"
					size="icon"
					aria-label="Edit {(caption ?? title).toLowerCase()}"
					title="Edit"
					onclick={onEdit}
				>
					<Icon name="pencil" />
				</Button>
			{/if}
		</div>
	{/snippet}
	{@render children()}
</Card>
