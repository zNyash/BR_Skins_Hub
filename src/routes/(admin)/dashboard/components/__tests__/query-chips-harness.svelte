<script lang="ts" module>
	export const calls: string[] = $state([]);
</script>

<script lang="ts">
	import QueryChips from "../query-chips.svelte";

	let { query, width }: { query: string; width?: number } = $props();

	const groups = [
		{
			chips: [
				{ token: "type:tablet", label: "Tablets", count: 92, exclusive: ["type:mouse"] },
				{ token: "type:mouse", label: "Mice", count: 41, exclusive: ["type:tablet"] }
			]
		},
		{ chips: [{ token: "!has:image", label: "No images", count: 48 }] }
	];
</script>

<div style:width={width ? `${width}px` : undefined}>
	<QueryChips {groups} {query} label="Filter devices" onchange={(q) => calls.push(q)} />
</div>
