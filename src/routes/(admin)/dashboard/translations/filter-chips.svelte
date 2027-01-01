<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import * as ToggleGroup from "@brskins/ui/primitives/toggle-group";

	let {
		chips,
		value,
		total,
		onchange,
		label
	}: {
		chips: { id: string; label: string; count: number }[];
		/** A chip's id selects it; null selects "All"; anything else (e.g. "") selects nothing. */
		value: string | null;
		total: number;
		onchange: (id: string | null) => void;
		label: string;
	} = $props();

	const items = $derived([{ id: "all", label: t("public.search.all"), count: total }, ...chips]);

	// Bound through a getter so the group always shows the parent's value, even when a click
	// doesn't change it. Deselecting the current item gives "", which (like "All") means no filter.
	function select(next: string) {
		onchange(next === "" || next === "all" ? null : next);
	}
</script>

<!-- A non-zero spacing turns off the joined-button styles; the look matches QueryChips. -->
<ToggleGroup.Root
	type="single"
	aria-label={label}
	bind:value={() => value ?? "all", select}
	spacing={4}
	class="no-scrollbar flex w-auto gap-2 overflow-x-auto"
>
	{#each items as item (item.id)}
		<ToggleGroup.Item
			value={item.id}
			class="h-11 shrink-0 gap-1.5 rounded-full bg-layer-2 px-3 text-body text-text-muted hover:bg-layer-3 hover:text-text focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color data-[state=on]:bg-accent-color/15 data-[state=on]:text-accent-color min-[900px]:h-8"
		>
			{item.label}
			<span class="text-caption tabular-nums">{item.count}</span>
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
