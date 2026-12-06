<script lang="ts">
	import { Icon } from "@brskins/ui/icon";
	import type { ContrastRow } from "../contrast";

	let { rows }: { rows: ContrastRow[] } = $props();

	const failing = $derived(rows.filter((row) => !row.pass));
</script>

<div class="flex flex-col gap-1 border-t border-layer-2 pt-3">
	<span class="flex justify-between text-label text-text-muted">
		<span>Contrast (APCA)</span>
		<span class="tabular-nums">{rows.length - failing.length} of {rows.length} pass</span>
	</span>
	<ul class="flex flex-col gap-1">
		{#each failing as row (row.text + row.bg)}
			<li class="flex items-center gap-2 text-caption">
				<Icon name="triangle-alert" class="size-4 text-warning" />
				<span class="min-w-0 flex-1">{row.text} on {row.bg}</span>
				<span class="tabular-nums">Lc {row.lc} · needs {row.min}</span>
			</li>
		{/each}
	</ul>
</div>
