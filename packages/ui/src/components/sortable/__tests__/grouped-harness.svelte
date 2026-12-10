<script lang="ts">
	import { flushSync } from "svelte";
	import { sortable, type SortableOptions } from "../sortable";

	let {
		grouped = true,
		nested = false,
		scrollable = false,
		reveal = false,
		onMove = () => {},
		onOver,
		onTransfer,
		onPress
	}: {
		grouped?: boolean;
		/** Renders list C inside item a1. */
		nested?: boolean;
		/** List A gets eight items and scrolls inside a 200px column. */
		scrollable?: boolean;
		/** List B is collapsed to nothing until a drag starts (onStart), and again after (onEnd). */
		reveal?: boolean;
		onMove?: SortableOptions["onMove"];
		onOver?: SortableOptions["onOver"];
		onTransfer?: SortableOptions["onTransfer"];
		onPress?: SortableOptions["onPress"];
	} = $props();

	// svelte-ignore state_referenced_locally
	const lists = {
		A: scrollable ? ["a1", "a2", "a3", "a4", "a5", "a6", "a7", "a8"] : ["a1", "a2", "a3"],
		B: ["b1"]
	};
	let dragging = $state(false);
	// Only B's item takes drops onto it.
	const canNest = (_dragged: string, target: string) => target === "b1";
	const opts = (list: string): SortableOptions =>
		grouped
			? {
					group: "g",
					list,
					canNest,
					onMove,
					onOver,
					onTransfer,
					onPress,
					onStart: () => flushSync(() => (dragging = true)),
					onEnd: () => (dragging = false)
				}
			: { onMove };
</script>

<div style="display:flex;gap:40px;padding:20px" data-testid="board">
	{#each Object.entries(lists) as [id, items] (id)}
		<div
			data-testid="list-{id}"
			style="width:{reveal && id === 'B' && !dragging
				? '0;overflow:hidden'
				: '200px'};flex:none;display:flex;flex-direction:column;gap:4px;{scrollable && id === 'A'
				? 'max-height:200px;overflow-y:auto'
				: 'min-height:200px'}"
			use:sortable={opts(id)}
		>
			{#each items as item (item)}
				<div
					data-sortable-item={item}
					data-testid={item}
					style="flex:none;min-height:48px;background:#333"
				>
					{item}
					{#if nested && item === "a1"}
						<div
							data-testid="list-C"
							style="min-height:80px;margin:8px;background:#555"
							use:sortable={opts("C")}
						></div>
					{/if}
				</div>
			{/each}
		</div>
	{/each}
</div>
