<script lang="ts">
	import { dev } from "$app/environment";
	import { optimizedSrcset } from "$lib/images";
	import { placeholderUrl } from "$lib/thumbhash";
	import { t } from "$lib/i18n/t.svelte";
	import { cn } from "@brskins/ui/utils";
	import { SvelteSet } from "svelte/reactivity";
	import { galleryFold } from "./skin-page";

	// One row of the images after the main one, each opening the viewer. Images that don't fit fold
	// into a "+N" last tile, which opens the viewer at the first of them. One image needs no row.
	let {
		images,
		hashes,
		main,
		onopen
	}: {
		images: string[];
		hashes?: string[];
		/** The image shown above the row, left out of it. */
		main: number | null;
		onopen: (index: number, tile: HTMLElement) => void;
	} = $props();

	const tiles = $derived(images.flatMap((src, index) => (index === main ? [] : [{ src, index }])));
	// Phones, from sm, from lg.
	const folds = $derived([2, 3, 4].map((cap) => galleryFold(tiles.length, cap)));
	const HIDE = ["max-sm:hidden", "sm:max-lg:hidden", "lg:hidden"];
	// Each tile's width at each breakpoint, so the browser picks a file sharp enough for it.
	const sizes = $derived(
		`(min-width: 1024px) ${Math.round(1040 / folds[2].columns)}px, ` +
			`(min-width: 640px) ${Math.round(100 / folds[1].columns)}vw, ${Math.round(100 / folds[0].columns)}vw`
	);
	// On screen at this width. getClientRects, not checkVisibility, which Safari only has from 17.4.
	const shown = (el: HTMLElement | undefined) => (el?.getClientRects().length ?? 0) > 0;
	const SHOW = ["sm:hidden", "max-sm:hidden lg:hidden", "max-lg:hidden"];

	const buttons: HTMLElement[] = $state([]);
	// Images the optimizer couldn't serve fall back to the original.
	const failed = new SvelteSet<number>();

	/** The tile for an image, for focus when the viewer closes on it; the "+N" tile when it's folded. */
	export function tile(index: number): HTMLElement | undefined {
		const at = tiles.findIndex((tile) => tile.index === index);
		if (at === -1) return undefined;
		if (shown(buttons[at])) return buttons[at];
		// Folded at this width: the last tile on screen is the "+N".
		return buttons.findLast(shown);
	}
</script>

{#if tiles.length > 0}
	<div
		class="grid grid-cols-[repeat(var(--c2),minmax(0,1fr))] gap-2 sm:grid-cols-[repeat(var(--c3),minmax(0,1fr))] lg:grid-cols-[repeat(var(--c4),minmax(0,1fr))]"
		style="--c2: {folds[0].columns}; --c3: {folds[1].columns}; --c4: {folds[2].columns}"
	>
		<!-- Keyed by position: the same image twice in a skin's previews would break a keyed list. -->
		{#each tiles as { src, index }, i (index)}
			{@const placeholder = placeholderUrl(hashes?.[index])}
			{@const more = folds.map((fold) => (fold.more > 0 && i === fold.columns - 1 ? fold.more : 0))}
			<button
				bind:this={buttons[i]}
				type="button"
				class={cn(
					"relative aspect-video cursor-zoom-in overflow-hidden rounded-md bg-layer-2 focus-visible:outline-2 focus-visible:outline-accent-color",
					folds.map((fold, b) => (i >= fold.columns ? HIDE[b] : ""))
				)}
				onclick={(e) => onopen(index, e.currentTarget)}
			>
				<img
					{src}
					srcset={failed.has(index) ? undefined : optimizedSrcset(src, !dev)}
					{sizes}
					loading="lazy"
					decoding="async"
					alt=""
					onerror={() => failed.add(index)}
					style={placeholder ? `background-image: url("${placeholder}")` : undefined}
					class="size-full bg-cover bg-center object-cover"
				/>
				<span class="sr-only">{t("public.carousel.view_full", { n: index + 1 })}</span>
				<!-- One "+N" per width, so only the one on screen is shown and read. -->
				{#each more as count, b (b)}
					{#if count > 0}
						<span
							class={cn(
								"absolute inset-0 grid place-items-center bg-crust/70 text-section-title text-text",
								SHOW[b]
							)}><span class="sr-only">, </span>+{count}</span
						>
					{/if}
				{/each}
			</button>
		{/each}
	</div>
{/if}
