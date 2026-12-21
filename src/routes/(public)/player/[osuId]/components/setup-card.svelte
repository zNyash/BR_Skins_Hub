<script lang="ts">
	import type { Snippet } from "svelte";
	import { t } from "$lib/i18n/t.svelte";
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
		menu,
		class: className = "",
		children
	}: {
		title: string;
		caption?: string;
		icon: string;
		image?: string;
		mainInput?: boolean;
		badge?: Snippet;
		/** The card's "…" (a linked device's report menu), after the badges. */
		menu?: Snippet;
		class?: string;
		children: Snippet;
	} = $props();
</script>

<Card
	{title}
	{caption}
	{icon}
	{image}
	imageLabel={(name) => t("common.bigger_photo", { title: name })}
	class={cn("@container min-w-0", className)}
>
	{#snippet trailing()}
		<!-- Wraps on narrow cards, where the badges don't fit next to the title. -->
		<div class="flex flex-wrap items-center justify-end gap-2">
			{#if mainInput}
				<Badge variant="accent">{t("public.setup.main_input")}</Badge>
			{/if}
			{@render badge?.()}
			{@render menu?.()}
		</div>
	{/snippet}
	{@render children()}
</Card>
