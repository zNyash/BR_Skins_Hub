<script lang="ts">
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { progress, type Card } from "$convex/lib/roadmap";
	import type { RoadmapBoard } from "../board.svelte";

	let {
		board,
		parent,
		items,
		onOpen
	}: { board: RoadmapBoard; parent: Card; items: Card[]; onOpen: (id: string) => void } = $props();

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

<ul class="flex flex-col gap-1">
	{#each items as item (item._id)}
		{@const part = isPart(item._id)}
		<li class="flex items-center gap-2 rounded-md bg-layer-2 px-2 py-1">
			{#if part}
				{@const p = progress(board.cards, item._id)}
				<Icon name="layers" class="size-4 shrink-0 text-text-muted" />
				<button
					type="button"
					class="min-w-0 flex-1 truncate py-1 text-left text-body-strong hover:underline"
					onclick={() => onOpen(item._id)}
				>
					{item.title}
				</button>
				<span class="text-caption text-text-muted tabular-nums">{p.done}/{p.total}</span>
			{:else}
				<input
					type="checkbox"
					checked={!!item.done}
					aria-label="Done: {item.title}"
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
					onclick={() => onOpen(item._id)}
				>
					{item.title}
				</button>
			{/if}
		</li>
	{/each}
	{#if canAdd}
		<li>
			<input
				bind:value={draft}
				placeholder="Add an idea"
				aria-label="Add an idea to {parent.title}"
				class="w-full rounded-md bg-transparent px-2 py-2 text-body placeholder:text-text-muted hover:bg-layer-2 focus:bg-layer-2 focus:outline-none"
				onkeydown={(e) => e.key === "Enter" && (e.preventDefault(), add())}
				onblur={add}
			/>
		</li>
	{/if}
</ul>
