<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "@brskins/ui/utils";
	import { isReady, progress, type Card, type TreeCard } from "$convex/lib/roadmap";
	import RoadmapCard from "./roadmap-card.svelte";
	import { matches } from "../search";

	let {
		label,
		cards,
		all,
		query,
		openId,
		sunk = false,
		onOpen,
		top
	}: {
		label: string;
		cards: TreeCard[];
		/** Every card, for readiness, progress and Needs titles. */
		all: Card[];
		query: string;
		openId: string | null;
		/** Ideas sit a step lower than the working columns. */
		sunk?: boolean;
		onOpen: (id: string) => void;
		/** Shown above the cards (the new-idea field). */
		top?: Snippet;
	} = $props();

	const titleOf = (id: string) => all.find((c) => c._id === id)?.title;
</script>

<section
	aria-label={label}
	class={cn("flex min-h-0 min-w-0 flex-col gap-2 rounded-lg p-2", sunk ? "bg-crust" : "bg-layer-1")}
>
	<header class="flex items-baseline gap-2 px-2 pt-1">
		<h2 class="text-label tracking-wide text-text uppercase">{label}</h2>
		<span class="text-caption text-text-muted tabular-nums">{cards.length}</span>
	</header>
	<div class="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain">
		{@render top?.()}
		{#each cards as card (card._id)}
			<RoadmapCard
				{card}
				ready={isReady(all, card._id)}
				progress={progress(all, card._id)}
				needs={(card.needs ?? []).map(titleOf).filter((t) => t !== undefined)}
				faded={!!query && !matches(card, query)}
				open={openId === card._id}
				{onOpen}
			/>
		{/each}
	</div>
</section>
