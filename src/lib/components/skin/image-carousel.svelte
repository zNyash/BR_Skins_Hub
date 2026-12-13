<script lang="ts">
	import { resolve } from "$app/paths";
	import { t } from "$lib/i18n/t.svelte";
	import { SvelteSet } from "svelte/reactivity";
	import type { Doc } from "$convex/_generated/dataModel";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";

	type Radius = "top" | "bottom" | "left" | "right" | "full" | "none";

	const RADIUS_CLASS: Record<Radius, string> = {
		top: "radius-t-inherit",
		bottom: "radius-b-inherit",
		left: "radius-l-inherit",
		right: "radius-r-inherit",
		full: "radius-inherit",
		none: ""
	};

	let {
		skin,
		linked = true,
		radius = "top",
		eager = false,
		onopen
	}: {
		skin: Doc<"skins">;
		/** In lists: images link to the skin page, arrows show on hover and stay out of the tab order. */
		linked?: boolean;
		radius?: Radius;
		/** Load the first image right away (a page's main image). Lists leave it lazy. */
		eager?: boolean;
		/** Makes each image a button that opens it big (the skin page's image viewer). */
		onopen?: (index: number, slide: HTMLElement) => void;
	} = $props();

	let scroller = $state<HTMLElement>();
	let currentIndex = $state(0);

	// Only the images someone may look at get a src: the first one, then the shown one and its
	// neighbours once the carousel is hovered, focused or swiped. A list of skins would otherwise
	// fetch and decode every full-size preview of every skin at once.
	const wanted = new SvelteSet([0]);

	const total = $derived(skin.preview_images.length);
	const href = $derived(resolve("/(public)/skins/[skinId]", { skinId: skin._id }));

	function warmUp() {
		if (total === 0) return;
		wanted.add(currentIndex);
		wanted.add((currentIndex + 1) % total);
		wanted.add((currentIndex - 1 + total) % total);
	}

	// Both wrap around: previous from the first image goes to the last, and vice versa.
	function go(index: number) {
		if (!scroller) return;
		const target = (index + total) % total;
		const smooth = !matchMedia("(prefers-reduced-motion: reduce)").matches;
		scroller.scrollTo({
			left: target * scroller.clientWidth,
			behavior: smooth ? "smooth" : "instant"
		});
	}

	/** Jumps to an image without animating (the viewer closing on it) and returns its slide. */
	export function show(index: number): HTMLElement | undefined {
		if (!scroller) return;
		scroller.scrollTo({ left: index * scroller.clientWidth, behavior: "instant" });
		currentIndex = index;
		warmUp();
		return scroller.children[index] as HTMLElement | undefined;
	}

	function onScroll() {
		if (!scroller) return;
		currentIndex = Math.round(scroller.scrollLeft / scroller.clientWidth);
		warmUp();
	}
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="group/carousel relative aspect-video overflow-hidden {RADIUS_CLASS[radius]}"
	onpointerenter={warmUp}
	onfocusin={warmUp}
>
	<!-- Native scroll snapping: swipes on touch, and each slide keeps its full width in every browser.
	     Browsers make a scroller a tab stop when nothing inside takes focus; the arrows are the keyboard path. -->
	<div
		bind:this={scroller}
		onscroll={onScroll}
		tabindex="-1"
		class="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
	>
		<!-- Keyed by position: the same image twice in a skin's previews would break a keyed list. -->
		{#each skin.preview_images as image, i (i)}
			{@const img = { src: wanted.has(i) ? image : undefined, alt: wanted.has(i) ? skin.name : "" }}
			{#if linked}
				<!-- Mouse shortcut only: the card's title link is the keyboard and screen-reader path. -->
				<a {href} tabindex="-1" aria-hidden="true" class="size-full shrink-0 snap-start">
					<img
						src={img.src}
						alt=""
						loading="lazy"
						decoding="async"
						class="size-full object-cover"
					/>
				</a>
			{:else if onopen}
				<!-- Only the shown slide is a tab stop; the arrows reach the others. -->
				<button
					type="button"
					tabindex={i === currentIndex ? 0 : -1}
					aria-label={t("public.carousel.view_full", { n: i + 1 })}
					class="size-full shrink-0 cursor-zoom-in snap-start"
					onclick={(event) => onopen(i, event.currentTarget)}
				>
					<img
						src={img.src}
						alt=""
						loading={eager && i === 0 ? "eager" : "lazy"}
						decoding="async"
						class="size-full object-cover"
					/>
				</button>
			{:else}
				<img
					src={img.src}
					alt={img.alt}
					loading={eager && i === 0 ? "eager" : "lazy"}
					decoding="async"
					class="size-full shrink-0 snap-start object-cover"
				/>
			{/if}
		{/each}
	</div>

	{#if total > 1}
		<!-- Position thumb: its width says how many previews there are, its place which one is shown. -->
		<div class="pointer-events-none absolute inset-x-0 bottom-0 h-0.5">
			<div
				class="h-full bg-accent-color transition-transform duration-300 ease-out motion-reduce:transition-none"
				style="width: {100 / total}%; transform: translateX({currentIndex * 100}%);"
			></div>
		</div>

		<!-- Arrows: always shown on the skin page; in lists only on hover, and never on touch (swipe instead). -->
		{#each [{ side: "left-2", icon: "chevron-left", label: t("public.carousel.previous"), to: -1 }, { side: "right-2", icon: "chevron-right", label: t("public.carousel.next"), to: 1 }] as arrow (arrow.side)}
			<span
				class="absolute top-1/2 {arrow.side} -translate-y-1/2 {linked
					? 'opacity-0 transition-opacity duration-fast group-hover/carousel:opacity-100 pointer-coarse:hidden'
					: ''}"
			>
				<Button
					onclick={() => go(currentIndex + arrow.to)}
					variant="secondary"
					size="icon-sm"
					aria-label={arrow.label}
					tabindex={linked ? -1 : undefined}
				>
					<Icon name={arrow.icon} class="size-5" />
				</Button>
			</span>
		{/each}
	{/if}
</div>
