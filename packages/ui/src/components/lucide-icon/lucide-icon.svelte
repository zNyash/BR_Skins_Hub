<script lang="ts">
	import type { SVGAttributes } from "svelte/elements";
	import { cn } from "@brskins/ui/utils";
	import { loadLucide, lucide } from "./lucide.svelte";

	let {
		name,
		class: className = "",
		ref = $bindable(null),
		...rest
	}: Omit<SVGAttributes<SVGSVGElement>, "name"> & {
		/** A Lucide icon name, chosen at runtime. */
		name: string;
		ref?: Element | null;
	} = $props();

	const data = $derived(lucide.icons[name]);

	// Not seeded by the page: fetch the set (once) and draw it when it arrives.
	$effect(() => {
		if (!data) loadLucide();
	});
</script>

{#if data}
	<svg
		bind:this={ref}
		{...rest}
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 {data.width} {data.height}"
		width="1em"
		height="1em"
		aria-hidden="true"
		class={cn("size-5 shrink-0", className)}
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- SVG paths from the Lucide set itself, looked up by name -->
		{@html data.body}
	</svg>
{:else}
	<span
		bind:this={ref}
		{...rest as Record<string, unknown>}
		aria-hidden="true"
		class={cn("inline-block size-5 shrink-0", className)}
	></span>
{/if}
