<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { flip } from "svelte/animate";
	import { Icon } from "@brskins/ui/icon";
	import { SORTABLE_GHOST_CLASS, SORTABLE_OVER_CLASS, sortable } from "@brskins/ui/sortable";
	import { cn } from "@brskins/ui/utils";
	import { progress, type Card } from "$convex/lib/roadmap";
	import { PLACEHOLDER, type BoardDrag } from "../board-drag.svelte";
	import { insideList } from "../drag";
	import type { RoadmapBoard } from "../board.svelte";

	let {
		board,
		drag,
		parent,
		items,
		onOpen
	}: {
		board: RoadmapBoard;
		drag: BoardDrag;
		parent: Card;
		items: Card[];
		onOpen: (id: string) => void;
	} = $props();

	const list = $derived(insideList(parent._id));

	let draft = $state("");

	const isPart = (id: string) => board.cards.some((c) => c.parent_id === id);
	// Cards nest three levels deep: a card inside a part can't hold more.
	const canAdd = $derived(
		!parent.parent_id || !board.cards.find((c) => c._id === parent.parent_id)?.parent_id
	);

	function add() {
		const title = draft.trim();
		draft = "";
		if (!title) return;
		board.save({
			kind: "create",
			tempId: crypto.randomUUID(),
			title,
			stage: "ideas",
			parent_id: parent._id
		});
	}
</script>

<ul class="flex min-h-10 flex-col gap-1" use:sortable={drag.options(list, () => items)}>
	{#each drag.rows(list, items) as item (item === PLACEHOLDER ? PLACEHOLDER : item._id)}
		<li
			animate:flip={{ duration: 150 }}
			data-sortable-item={item === PLACEHOLDER ? undefined : item._id}
			data-no-drag={item !== PLACEHOLDER && board.isNew(item._id) ? "" : undefined}
			data-sortable-placeholder={item === PLACEHOLDER || undefined}
			class={item === PLACEHOLDER
				? "h-10 rounded-md border border-dashed border-layer-5"
				: cn(
						"flex items-center gap-2 rounded-md bg-layer-2 px-2 py-1",
						!board.readOnly && "cursor-grab",
						SORTABLE_GHOST_CLASS,
						SORTABLE_OVER_CLASS
					)}
		>
			{#if item === PLACEHOLDER}
				<!-- the slot a dragged card would land in -->
			{:else if isPart(item._id)}
				{@const p = progress(board.cards, item._id)}
				<Icon name="layers" class="size-4 shrink-0 text-text-muted" />
				<button
					type="button"
					class="min-w-0 flex-1 truncate py-1 text-left text-body-strong hover:underline"
					data-sortable-handle
					onclick={() => onOpen(item._id)}
				>
					{item.title}
				</button>
				<span class="text-caption text-text-muted tabular-nums">{p.done}/{p.total}</span>
			{:else}
				<input
					type="checkbox"
					checked={!!item.done}
					disabled={board.readOnly}
					aria-label={t("dashboard.roadmap.done_item", { title: item.title })}
					class="size-4 shrink-0 accent-[var(--success)]"
					onchange={(e) =>
						board.save({
							kind: "update",
							id: item._id,
							patch: { done: e.currentTarget.checked }
						})}
				/>
				<button
					type="button"
					class={cn(
						"min-w-0 flex-1 truncate py-1 text-left text-body hover:underline",
						item.done && "text-text-muted line-through"
					)}
					data-sortable-handle
					onclick={() => onOpen(item._id)}
				>
					{item.title}
				</button>
			{/if}
		</li>
	{/each}
</ul>
{#if canAdd && !board.readOnly}
	<input
		bind:value={draft}
		placeholder={t("dashboard.roadmap.add_idea")}
		aria-label={t("dashboard.roadmap.add_idea_to", { title: parent.title })}
		class="w-full rounded-md bg-transparent px-2 py-2 text-body placeholder:text-text-muted hover:bg-layer-2 focus:bg-layer-2 focus:outline-none"
		onkeydown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
		onblur={add}
	/>
{/if}
