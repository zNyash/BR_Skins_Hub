<script lang="ts">
	import { sortable, type SortableOptions } from "../sortable";

	let {
		grouped = true,
		onMove = () => {},
		onOver,
		onTransfer,
		onPress
	}: {
		grouped?: boolean;
		onMove?: SortableOptions["onMove"];
		onOver?: SortableOptions["onOver"];
		onTransfer?: SortableOptions["onTransfer"];
		onPress?: SortableOptions["onPress"];
	} = $props();

	const lists = { A: ["a1", "a2", "a3"], B: ["b1"] };
	// Only B's item takes drops onto it.
	const canNest = (_dragged: string, target: string) => target === "b1";
</script>

<div style="display:flex;gap:40px;padding:20px">
	{#each Object.entries(lists) as [id, items] (id)}
		<div
			data-testid="list-{id}"
			style="width:200px;min-height:200px;display:flex;flex-direction:column;gap:4px"
			use:sortable={grouped
				? { group: "g", list: id, canNest, onMove, onOver, onTransfer, onPress }
				: { onMove }}
		>
			{#each items as item (item)}
				<div data-sortable-item={item} data-testid={item} style="height:48px;background:#333">
					{item}
				</div>
			{/each}
		</div>
	{/each}
</div>
