<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { say } from "$lib/search/suggest";
	import type { Dir, Text } from "$lib/search/types";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";

	type SortOption = { key: string; label: Text; dir: Dir; words?: Record<Dir, Text> };

	let {
		sorts,
		value,
		onchange
	}: {
		sorts: readonly SortOption[];
		value: { key: string; dir: Dir };
		onchange: (key: string, dir: Dir) => void;
	} = $props();

	const current = $derived(sorts.find((s) => s.key === value.key) ?? sorts[0]);
	const flip = (dir: Dir): Dir => (dir === "asc" ? "desc" : "asc");
	// Names read A–Z with the arrow pointing down the alphabet; counts and dates, most first.
	const dirIcon = (dir: Dir) => (dir === "asc" ? "arrow-up-narrow-wide" : "arrow-down-wide-narrow");
	const orderLabel = $derived(
		t("public.players.sort_order", {
			order: current.words ? say(t, current.words[value.dir]) : value.dir
		})
	);

	// On phones the row scrolls sideways; bring the active chip into it (the row only, never the page).
	let row = $state<HTMLElement>();
	$effect(() => {
		const chip = row?.querySelector<HTMLElement>(`[data-sort="${current.key}"]`);
		if (!row || !chip) return;
		const left = chip.offsetLeft - row.offsetLeft;
		if (left < row.scrollLeft || left + chip.offsetWidth > row.scrollLeft + row.clientWidth) {
			row.scrollTo({ left: left - 8 });
		}
	});
</script>

<!-- One chip per sort; clicking the active one flips its order. Scrolls sideways on phones instead
     of wrapping, so the line keeps its height. -->
<div
	bind:this={row}
	role="radiogroup"
	aria-label={t("public.players.sort")}
	class="-m-1 flex min-w-0 items-center gap-1 overflow-x-auto p-1 [scrollbar-width:none]"
>
	{#each sorts as sort (sort.key)}
		{@const on = sort.key === current.key}
		<button
			type="button"
			role="radio"
			aria-checked={on}
			aria-label={on ? `${say(t, sort.label)}, ${orderLabel}` : say(t, sort.label)}
			title={on ? orderLabel : undefined}
			data-sort={sort.key}
			onclick={() => onchange(sort.key, on ? flip(value.dir) : sort.dir)}
			class={cn(
				"flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-caption font-medium transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-accent-color sm:h-7",
				on ? "bg-layer-3 text-text" : "bg-layer-1 text-text-muted hover:bg-layer-2 hover:text-text"
			)}
		>
			{say(t, sort.label)}
			{#if on}<Icon name={dirIcon(value.dir)} class="-mr-1 size-3.5 text-text-muted" />{/if}
		</button>
	{/each}
</div>
