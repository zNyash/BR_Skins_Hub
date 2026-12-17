<script lang="ts" module>
	export type QueryChip = {
		/** The search token the chip stands for, e.g. `!has:setup`. */
		token: string;
		label: string;
		count: number;
		/** Tokens this chip replaces when turned on. */
		exclusive?: readonly string[];
	};
</script>

<script lang="ts">
	import { cn } from "@brskins/ui/utils";
	import { hasToken, toggleToken } from "$lib/search/edit";

	let {
		groups,
		query,
		onchange,
		label
	}: {
		/** Chips in a row; groups are split by a divider. */
		groups: { chips: QueryChip[] }[];
		query: string;
		onchange: (query: string) => void;
		label: string;
	} = $props();

	// Which edges hide chips, so the row fades there.
	type Fade = "none" | "start" | "end" | "both";
	const EDGE = "32px";
	const MASKS: Record<Fade, string | undefined> = {
		none: undefined,
		start: `linear-gradient(to right, transparent, #000 ${EDGE})`,
		end: `linear-gradient(to left, transparent, #000 ${EDGE})`,
		both: `linear-gradient(to right, transparent, #000 ${EDGE}, #000 calc(100% - ${EDGE}), transparent)`
	};
	let row = $state<HTMLElement>();
	let fade = $state<Fade>("none");

	function measure() {
		if (!row) return;
		const before = row.scrollLeft > 1;
		const after = row.scrollLeft + row.clientWidth < row.scrollWidth - 1;
		fade = before && after ? "both" : before ? "start" : after ? "end" : "none";
	}

	$effect(() => {
		if (!row) return;
		const observer = new ResizeObserver(measure);
		observer.observe(row);
		return () => observer.disconnect();
	});
</script>

<!-- Each chip toggles its own token in the search, so the query stays the only filter state. -->
<!-- Wraps on wide screens. Phones get one row that scrolls sideways; the edge with more chips
     fades out so it reads as scrollable. -->
<div
	bind:this={row}
	role="group"
	aria-label={label}
	data-fade={fade}
	onscroll={measure}
	class="no-scrollbar flex items-center gap-2 max-[899px]:overflow-x-auto max-[899px]:overscroll-x-contain min-[900px]:flex-wrap"
	style:mask-image={MASKS[fade]}
>
	{#each groups as group, i (i)}
		{#if i > 0}
			<span role="separator" aria-orientation="vertical" class="h-5 w-px shrink-0 bg-layer-5"
			></span>
		{/if}
		{#each group.chips as chip (chip.token)}
			{@const on = hasToken(query, chip.token)}
			<button
				type="button"
				aria-pressed={on}
				class={cn(
					"flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-body transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color min-[900px]:h-8",
					on
						? "bg-accent-color/15 text-accent-color"
						: "bg-layer-2 text-text-muted hover:bg-layer-3 hover:text-text"
				)}
				onclick={() => onchange(toggleToken(query, chip.token, chip.exclusive))}
			>
				{chip.label}
				<span class="text-caption tabular-nums">{chip.count}</span>
			</button>
		{/each}
	{/each}
</div>
