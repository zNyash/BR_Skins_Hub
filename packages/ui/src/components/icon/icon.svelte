<script lang="ts">
	import icons from "virtual:icons";
	import { cn } from "@brskins/ui/utils";

	let {
		name,
		set = "lucide",
		class: className = ""
	}: {
		name: string;
		set?: string;
		class?: string;
	} = $props();

	const icon = $derived(name.includes(":") ? name : `${set}:${name}`);
	// Bundled at build time (src/lib/icons), so the SVG is in the server-rendered HTML.
	const data = $derived(icons[icon]);

	$effect(() => {
		if (import.meta.env.DEV && !data) {
			console.warn(`Icon "${icon}" isn't bundled: use its name as a plain string literal in src/.`);
		}
	});
</script>

{#if data}
	<svg
		xmlns="http://www.w3.org/2000/svg"
		viewBox="0 0 {data.width} {data.height}"
		width="1em"
		height="1em"
		aria-hidden="true"
		class={cn("size-5 shrink-0", className)}
	>
		<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted SVG paths from the Iconify sets, picked at build time -->
		{@html data.body}
	</svg>
{:else}
	<span aria-hidden="true" class={cn("inline-block size-5 shrink-0", className)}></span>
{/if}
