<script lang="ts">
	import { prefersReducedMotion } from "@brskins/ui/motion";
	import type { Snippet } from "svelte";
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { dev } from "$app/environment";
	import { t } from "$lib/i18n/t.svelte";
	import { optimizedSrc } from "$lib/images";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { wrapIndex } from "./viewer";

	/** A skin's previews fullscreen: a top bar (name, count, download), the image, thumbnails. */
	let {
		open = $bindable(false),
		index = $bindable(0),
		skin,
		download,
		opener = null,
		onclose
	}: {
		open?: boolean;
		index?: number;
		skin: { name: string; author?: string; preview_images: string[] };
		/** The page's download button, so a download here counts on the page too. */
		download?: Snippet;
		/** What gets focus back on close: the image that opened the viewer (Safari doesn't focus a
		 * clicked button, so the default "whatever had focus" would be the page itself). */
		opener?: HTMLElement | null;
		/** Called as it closes with the image last shown; returns what should get focus instead of
		 * `opener` (the page's carousel moves to that image and hands back its slide). */
		onclose?: (index: number) => HTMLElement | null | undefined;
	} = $props();

	const total = $derived(skin.preview_images.length);
	let scroller = $state<HTMLElement>();
	let thumbs = $state<HTMLElement[]>([]);
	let closeButton = $state<HTMLElement | null>(null);
	// The first scroll after opening jumps straight to the image; later ones glide.
	let placed = false;
	// Set when a swipe (not a key, arrow or thumbnail) changed `index`: the strip is already there.
	let fromScroll = false;

	function go(to: number) {
		index = wrapIndex(to, total);
	}

	// Keys, arrows and thumbnails change `index`; the swipe strip follows it.
	$effect(() => {
		const el = scroller;
		const target = index;
		if (!el || !open) {
			placed = false;
			return;
		}
		if (fromScroll) {
			fromScroll = false;
			placed = true;
			thumbs[target]?.scrollIntoView({ block: "nearest", inline: "nearest" });
			return;
		}
		const left = target * el.clientWidth;
		if (Math.abs(el.scrollLeft - left) > 1) {
			const smooth = placed && !prefersReducedMotion();
			el.scrollTo({ left, behavior: smooth ? "smooth" : "instant" });
		}
		placed = true;
		thumbs[target]?.scrollIntoView({ block: "nearest", inline: "nearest" });
	});

	// A swipe moves the strip; `index` follows once it has settled. Reading it mid-scroll would grab
	// the slides a smooth scroll glides past (e.g. two quick "Next" clicks).
	let settle: ReturnType<typeof setTimeout> | undefined;
	function onScroll() {
		clearTimeout(settle);
		settle = setTimeout(() => {
			if (!scroller) return;
			const reached = Math.round(scroller.scrollLeft / scroller.clientWidth);
			if (reached === index) return;
			// Only the counter and thumbnails follow; scrolling the strip from here would fight a
			// finger that is still on it.
			fromScroll = true;
			index = reached;
		}, 120);
	}

	/** A click on empty space (not a button, image or text inside it) closes, like the backdrop. */
	function closeOnEmpty(event: MouseEvent) {
		if (event.target === event.currentTarget) open = false;
	}

	/** Same, beside an image. An image that hasn't loaded yet has no size, so the click lands on the
	 * slide: that one doesn't close, or a click on a slow image would shut the viewer. */
	function closeBesideImage(event: MouseEvent) {
		const img = (event.currentTarget as HTMLElement).querySelector("img");
		if (img && !(img.complete && img.naturalWidth > 0)) return;
		closeOnEmpty(event);
	}

	function onKeydown(event: KeyboardEvent) {
		if (event.key === "ArrowRight") go(index + 1);
		else if (event.key === "ArrowLeft") go(index - 1);
		else return;
		event.preventDefault();
		// On the thumbnail strip, focus moves with the image, so Enter and Tab carry on from there.
		if (thumbs.includes(document.activeElement as HTMLElement)) thumbs[index]?.focus();
	}
</script>

<DialogPrimitive.Root bind:open>
	<DialogPrimitive.Portal>
		<DialogPrimitive.Overlay
			class="fixed inset-0 z-50 bg-black/90 popup-fade duration-slow data-closed:duration-base"
		/>
		<DialogPrimitive.Content
			class="fixed inset-0 z-50 flex flex-col text-text popup-fade duration-slow outline-none data-closed:duration-base"
			onkeydown={onKeydown}
			onOpenAutoFocus={(event) => {
				// The first focusable is the Download link: a held Enter would download the skin.
				event.preventDefault();
				closeButton?.focus();
			}}
			onCloseAutoFocus={(event) => {
				const target = onclose?.(index) ?? opener;
				if (!target) return;
				event.preventDefault();
				target.focus({ preventScroll: true });
			}}
		>
			<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
			<header class="flex items-center gap-3 bg-surface/80 px-4 py-2" onclick={closeOnEmpty}>
				<div class="flex min-w-0 flex-col">
					<DialogPrimitive.Title class="truncate text-body-strong"
						>{skin.name}</DialogPrimitive.Title
					>
					{#if skin.author}
						<p class="truncate text-caption text-text-muted">
							{t("public.skin.by", { author: skin.author })}
						</p>
					{/if}
				</div>
				{#if total > 1}
					<span class="ml-auto shrink-0 text-caption text-text-muted tabular-nums"
						>{index + 1} / {total}</span
					>
				{/if}
				<div class="flex shrink-0 items-center gap-2 {total > 1 ? '' : 'ml-auto'}">
					{@render download?.()}
					<DialogPrimitive.Close>
						{#snippet child({ props })}
							<Button
								{...props}
								bind:ref={closeButton}
								variant="ghost"
								size="icon"
								aria-label={t("common.close")}
							>
								<Icon name="x" class="size-5" />
							</Button>
						{/snippet}
					</DialogPrimitive.Close>
				</div>
			</header>

			<!-- The images side by side with scroll snapping, so a swipe moves between them on touch. -->
			<div class="viewer-pop relative min-h-0 flex-1">
				<div
					bind:this={scroller}
					onscroll={onScroll}
					tabindex="-1"
					class="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
				>
					<!-- Keyed by position: the same image twice in a skin's previews would break a keyed list. -->
					{#each skin.preview_images as src, i (i)}
						<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
						<div
							class="flex size-full shrink-0 snap-start items-center justify-center p-4"
							onclick={closeBesideImage}
						>
							<img
								{src}
								alt={t("public.viewer.image_alt", { n: i + 1, name: skin.name })}
								loading={Math.abs(i - index) <= 1 ? "eager" : "lazy"}
								decoding="async"
								class="max-h-full max-w-full rounded-md object-contain"
							/>
						</div>
					{/each}
				</div>
				{#if total > 1}
					{#each [{ side: "left-3", icon: "chevron-left", label: t("public.viewer.previous"), to: -1 }, { side: "right-3", icon: "chevron-right", label: t("public.viewer.next"), to: 1 }] as arrow (arrow.side)}
						<span class="absolute top-1/2 {arrow.side} -translate-y-1/2 pointer-coarse:hidden">
							<Button
								variant="secondary"
								size="icon"
								aria-label={arrow.label}
								onclick={() => go(index + arrow.to)}
							>
								<Icon name={arrow.icon} class="size-5" />
							</Button>
						</span>
					{/each}
				{/if}
			</div>

			{#if total > 1}
				<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
				<div
					data-viewer-thumbs
					class="flex gap-2 overflow-x-auto bg-surface/80 p-2 sm:justify-center"
					onclick={closeOnEmpty}
				>
					{#each skin.preview_images as src, i (i)}
						<!-- One tab stop for the strip (the current image); arrow keys move along it. -->
						<button
							bind:this={thumbs[i]}
							type="button"
							tabindex={i === index ? 0 : -1}
							aria-label={t("public.viewer.thumbnail", { n: i + 1 })}
							aria-current={i === index}
							onclick={() => (index = i)}
							class="h-12 shrink-0 overflow-hidden rounded-md outline-2 outline-offset-2 transition-opacity duration-fast sm:h-14 {i ===
							index
								? 'outline-accent-color'
								: 'opacity-50 outline-transparent hover:opacity-100'}"
						>
							<!-- The card size is plenty for a thumbnail, and usually cached already. If the
							     optimizer can't serve it, the original takes its place. -->
							<img
								src={optimizedSrc(src, 640, !dev)}
								alt=""
								loading="lazy"
								onerror={({ currentTarget }) => {
									const img = currentTarget as HTMLImageElement;
									if (img.getAttribute("src") !== src) img.src = src;
								}}
								class="aspect-video h-full object-cover"
							/>
						</button>
					{/each}
				</div>
			{/if}
		</DialogPrimitive.Content>
	</DialogPrimitive.Portal>
</DialogPrimitive.Root>

<style>
	/* The backdrop and the viewer fade (popup-fade); the image also grows from 97% as it opens and
	   shrinks back as it closes. A transition on the states bits-ui marks, so closing halfway through
	   opening turns around from where it is. Reduced motion: the fade alone. */
	.viewer-pop {
		transition: scale var(--duration-slow) var(--ease-out);
	}

	:global(:where(html:not([data-reduced-motion]))) :global([data-starting-style]) .viewer-pop,
	:global(:where(html:not([data-reduced-motion]))) :global([data-ending-style]) .viewer-pop {
		scale: 0.97;
	}
</style>
