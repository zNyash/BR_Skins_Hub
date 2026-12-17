<script lang="ts">
	import { dev } from "$app/environment";
	import { optimizedSrcset } from "$lib/images";
	import { placeholderUrl } from "$lib/thumbhash";
	import { t } from "$lib/i18n/t.svelte";
	import { SvelteSet } from "svelte/reactivity";

	// Every image at once, each opening the viewer. One image needs no grid: the banner shows it.
	let {
		images,
		hashes,
		onopen
	}: {
		images: string[];
		hashes?: string[];
		onopen: (index: number, tile: HTMLElement) => void;
	} = $props();

	const tiles: HTMLElement[] = $state([]);
	// Images the optimizer couldn't serve fall back to the original.
	const failed = new SvelteSet<number>();

	/** The tile for an image, for focus when the viewer closes on it. */
	export function tile(index: number): HTMLElement | undefined {
		return tiles[index];
	}
</script>

{#if images.length > 1}
	<div class="grid grid-cols-2 gap-2 lg:grid-cols-3">
		<!-- Keyed by position: the same image twice in a skin's previews would break a keyed list. -->
		{#each images as image, i (i)}
			{@const placeholder = placeholderUrl(hashes?.[i])}
			<button
				bind:this={tiles[i]}
				type="button"
				aria-label={t("public.carousel.view_full", { n: i + 1 })}
				class="aspect-video cursor-zoom-in overflow-hidden rounded-md bg-layer-2 focus-visible:outline-2 focus-visible:outline-accent-color"
				onclick={(e) => onopen(i, e.currentTarget)}
			>
				<img
					src={image}
					srcset={failed.has(i) ? undefined : optimizedSrcset(image, !dev)}
					sizes="(min-width: 1024px) 300px, 50vw"
					loading="lazy"
					decoding="async"
					alt=""
					onerror={() => failed.add(i)}
					style={placeholder ? `background-image: url("${placeholder}")` : undefined}
					class="size-full bg-cover bg-center object-cover"
				/>
			</button>
		{/each}
	</div>
{/if}
