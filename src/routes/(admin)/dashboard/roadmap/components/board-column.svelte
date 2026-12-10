<script lang="ts">
	import type { Snippet } from "svelte";
	import { flip } from "svelte/animate";
	import { SORTABLE_GHOST_CLASS, SORTABLE_OVER_CLASS, sortable } from "@brskins/ui/sortable";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { isReady, progress, type Card, type TreeCard } from "$convex/lib/roadmap";
	import RoadmapCard from "./roadmap-card.svelte";
	import { PLACEHOLDER, type BoardDrag } from "../board-drag.svelte";
	import type { RoadmapBoard } from "../board.svelte";
	import { matches } from "../search";

	let {
		label,
		icon,
		collapsed = false,
		list,
		board,
		drag,
		cards,
		all,
		query,
		openId,
		sunk = false,
		onOpen,
		top
	}: {
		label: string;
		icon: string;
		/** Empty and nothing dragging: a thin strip, like Shipped. */
		collapsed?: boolean;
		/** Its sortable list id: the stage. */
		list: string;
		board: RoadmapBoard;
		drag: BoardDrag;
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

{#if collapsed}
	<section
		aria-label="{label}, empty"
		class="flex w-12 shrink-0 flex-col items-center gap-2 rounded-lg bg-layer-1 py-3 text-text-muted"
	>
		<Icon name={icon} class="size-4" />
		<span class="text-label tracking-wide uppercase [writing-mode:vertical-rl]">{label} · 0</span>
	</section>
{:else}
	<section
		aria-label={label}
		class={cn(
			"flex min-h-0 min-w-0 flex-1 flex-col gap-2 rounded-lg p-2",
			sunk ? "bg-crust" : "bg-layer-1"
		)}
	>
		<header class="flex items-baseline gap-2 px-2 pt-1">
			<h2 class="flex items-center gap-2 self-center text-label tracking-wide text-text uppercase">
				<Icon name={icon} class="size-4 text-text-muted" />{label}
			</h2>
			<span class="text-caption text-text-muted tabular-nums">{cards.length}</span>
		</header>
		<div class="flex min-h-24 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain">
			{@render top?.()}
			<!-- min-h so an empty column still takes drops. -->
			<div
				class="flex min-h-16 flex-1 flex-col gap-2"
				use:sortable={drag.options(list, () => cards)}
			>
				{#each drag.rows(list, cards) as row (row === PLACEHOLDER ? PLACEHOLDER : row._id)}
					<div
						animate:flip={{ duration: 150 }}
						data-sortable-item={row === PLACEHOLDER ? undefined : row._id}
						data-sortable-placeholder={row === PLACEHOLDER || undefined}
						style:height={row === PLACEHOLDER ? `${drag.draggedHeight}px` : undefined}
						class={row === PLACEHOLDER
							? "rounded-md border border-dashed border-layer-5"
							: cn("rounded-md", SORTABLE_GHOST_CLASS, SORTABLE_OVER_CLASS)}
					>
						{#if row !== PLACEHOLDER}
							<RoadmapCard
								card={row}
								{board}
								{drag}
								ready={isReady(all, row._id)}
								progress={progress(all, row._id)}
								needs={(row.needs ?? []).map(titleOf).filter((t) => t !== undefined)}
								faded={!!query && !matches(row, query)}
								open={openId === row._id}
								{onOpen}
							/>
						{/if}
					</div>
				{/each}
			</div>
		</div>
	</section>
{/if}
