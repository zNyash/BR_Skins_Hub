<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { LucideIcon } from "@brskins/ui/lucide-icon";
	import { flip } from "svelte/animate";
	import { SORTABLE_GHOST_CLASS, SORTABLE_OVER_CLASS, sortable } from "@brskins/ui/sortable";
	import { cn } from "@brskins/ui/utils";
	import type { TreeCard } from "$convex/lib/roadmap";
	import CardMenu from "./card-menu.svelte";
	import { PLACEHOLDER, type BoardDrag } from "../board-drag.svelte";
	import { insideList } from "../drag";
	import type { RoadmapBoard } from "../board.svelte";

	const REPO_PULL = "https://github.com/zNyash/BR_Skins_Hub/pull/";
	const chip = "rounded-sm bg-layer-3 px-2 text-caption leading-5 text-text-muted tabular-nums";

	let {
		card,
		board,
		drag,
		ready,
		progress,
		needs,
		faded = false,
		open = false,
		onOpen
	}: {
		card: TreeCard;
		board: RoadmapBoard;
		drag: BoardDrag;
		ready: boolean;
		progress: { done: number; total: number; parts: number };
		/** Titles of the cards this one waits on. */
		needs: string[];
		/** Doesn't match the search. */
		faded?: boolean;
		open?: boolean;
		onOpen: (id: string) => void;
	} = $props();

	const feature = $derived(card.children.length > 0);
	const count = $derived(
		progress.parts
			? t("dashboard.roadmap.parts", {
					count: progress.parts,
					done: progress.done,
					total: progress.total
				})
			: `${progress.done}/${progress.total}`
	);

	function onKeydown(event: KeyboardEvent) {
		const menuKey = event.key === "ContextMenu" || (event.shiftKey && event.key === "F10");
		if (menuKey && !board.readOnly) {
			event.preventDefault();
			drag.menuFor = card._id;
			return;
		}
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		onOpen(card._id);
	}
</script>

<div
	role="button"
	tabindex="0"
	aria-label={t("dashboard.roadmap.open", { title: card.title })}
	onclick={() => onOpen(card._id)}
	onkeydown={onKeydown}
	oncontextmenu={(e) => {
		if (board.readOnly) return;
		e.preventDefault();
		drag.menuFor = card._id;
	}}
	class={cn(
		"group/card relative flex cursor-pointer touch-manipulation flex-col gap-2 rounded-md bg-layer-2 text-left select-none",
		"hover:bg-layer-3 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color",
		feature ? "p-3" : "px-3 py-2",
		!ready && "opacity-55",
		faded && "opacity-30",
		open && "outline-2 -outline-offset-2 outline-accent-color"
	)}
>
	<!-- Shown on hover with a mouse; always there on touch, where there's no hover. -->
	{#if !board.readOnly}
		<CardMenu
			{board}
			{drag}
			{card}
			class="absolute top-1 right-1 data-[state=open]:opacity-100 [@media(hover:hover)]:opacity-0 [@media(hover:hover)]:group-focus-within/card:opacity-100 [@media(hover:hover)]:group-hover/card:opacity-100"
		/>
	{/if}
	<p class={cn("line-clamp-3 pr-6 break-words", feature ? "text-body-strong" : "text-body")}>
		{#if card.icon}
			<LucideIcon name={card.icon} class="mr-1 inline size-4 align-[-3px] text-text-muted" />
		{/if}
		{#if card.done}
			<Icon
				name="check"
				class="mr-1 inline size-4 align-[-3px] text-success"
				aria-label={t("dashboard.roadmap.done")}
			/>
		{/if}
		{card.title}
	</p>

	{#if card.summary}
		<p class="line-clamp-2 text-caption break-words text-text-muted">{card.summary}</p>
	{/if}

	{#if card.size || feature || needs.length || card.pr}
		<div class="flex flex-wrap items-center gap-1">
			{#if card.size}
				<span class={chip}>{card.size}</span>
			{/if}
			{#if feature}
				<span class={chip}>{count}</span>
			{/if}
			{#each needs as need (need)}
				<span class={cn(chip, "max-w-full truncate text-warning")}
					>{t("dashboard.roadmap.needs", { title: need })}</span
				>
			{/each}
			{#if card.pr}
				<a
					href="{REPO_PULL}{card.pr}"
					target="_blank"
					rel="noopener noreferrer"
					class={cn(chip, "flex items-center gap-1 text-success hover:bg-layer-4")}
					onclick={(e) => e.stopPropagation()}
				>
					<Icon name="git-pull-request" class="size-3" />#{card.pr}
				</a>
			{/if}
		</div>
	{/if}

	{#if feature && progress.total}
		<div class="h-0.5 overflow-hidden rounded-full bg-layer-4" aria-hidden="true">
			<div
				class="h-full bg-success transition-[width] duration-base"
				style:width="{(progress.done / progress.total) * 100}%"
			></div>
		</div>
	{/if}

	{#if feature && card.show_inside}
		{@const list = insideList(card._id)}
		<ul class="flex min-h-6 flex-col gap-1" use:sortable={drag.options(list, () => card.children)}>
			{#each drag.rows(list, card.children) as child (child === PLACEHOLDER ? PLACEHOLDER : child._id)}
				<li
					animate:flip={{ duration: 150 }}
					data-sortable-item={child === PLACEHOLDER ? undefined : child._id}
					data-no-drag={child !== PLACEHOLDER && board.isNew(child._id) ? "" : undefined}
					data-sortable-placeholder={child === PLACEHOLDER || undefined}
					class={child === PLACEHOLDER
						? "h-6 rounded-sm border border-dashed border-layer-5"
						: cn(
								"flex items-center gap-2 rounded-sm bg-layer-1 px-2 py-1 text-caption",
								SORTABLE_GHOST_CLASS,
								SORTABLE_OVER_CLASS
							)}
				>
					{#if child === PLACEHOLDER}
						<!-- the slot a dragged card would land in -->
					{:else if child.children.length}
						<span class="min-w-0 flex-1 truncate text-text">{child.title}</span>
						<span class="text-text-muted tabular-nums">
							{child.children.filter((c) => c.done).length}/{child.children.length}
						</span>
					{:else}
						<Icon
							name={child.done ? "check" : "dot"}
							class={cn("size-3 shrink-0", child.done ? "text-success" : "text-text-muted")}
						/>
						<span
							class={cn("min-w-0 flex-1 truncate", child.done && "text-text-muted line-through")}
						>
							{child.title}
						</span>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>
