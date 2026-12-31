<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAnchorAttributes, HTMLImgAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "@brskins/ui/utils";

	let {
		href,
		current = false,
		backgroundImage,
		backgroundProps,
		standIn,
		leading,
		children,
		trailing,
		class: className,
		ref = $bindable(null),
		...rest
	}: WithElementRef<HTMLAnchorAttributes> & {
		href: string;
		current?: boolean;
		backgroundImage?: string;
		backgroundProps?: HTMLImgAttributes;
		/** Draws only this text instead of the row's content: for rows far off screen in a long list. */
		standIn?: string;
		leading: Snippet;
		children: Snippet;
		trailing?: Snippet;
	} = $props();

	// Remembers which image failed, so a dead link shows the plain row instead of a broken image.
	let failed = $state<string | null>(null);
	// The image is assumed there, so one from the cache paints with the page. Only one found still
	// loading on mount is hidden, then fades in when it arrives.
	let pending = $state<string | null>(null);
	const showImage = $derived(
		standIn === undefined && Boolean(backgroundImage) && backgroundImage !== failed
	);
	// No image on screen: none, a failed one, or one still loading. Callers can style the row for it
	// with data-no-cover.
	const covered = $derived(showImage && pending !== backgroundImage);

	function checkLoaded(img: HTMLImageElement) {
		if (!img.complete || img.naturalWidth === 0) pending = img.getAttribute("src");
	}
</script>

<!-- Callers pass an href they already built with resolve(). -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
<a
	bind:this={ref}
	{...rest}
	{href}
	aria-current={current ? "true" : undefined}
	data-no-cover={covered ? undefined : ""}
	class={cn(
		"group/row relative isolate flex min-h-14 items-center gap-2 overflow-hidden rounded-lg p-2 transition-colors duration-fast",
		current ? "bg-layer-3" : "bg-layer-1 hover:bg-layer-2",
		className
	)}
>
	{#if showImage}
		<!-- Faded out behind the avatar and name on the left and the details on the right, so text over
		     a busy cover stays readable; it shows in between, and brightens on hover. -->
		<img
			{...backgroundProps}
			src={backgroundImage}
			alt=""
			onload={() => (pending = null)}
			onerror={() => (failed = backgroundImage ?? null)}
			{@attach checkLoaded}
			class={cn(
				"pointer-events-none absolute inset-0 size-full [mask-image:linear-gradient(90deg,transparent_25%,#000_50%,#000_65%,transparent_90%)] object-cover transition-opacity duration-base ease-out",
				covered ? "opacity-20 group-hover/row:opacity-30" : "opacity-0"
			)}
		/>
	{/if}
	{#if standIn !== undefined}
		{standIn}
	{:else}
		<div class="relative z-10 flex min-w-0 flex-1 items-center gap-2">
			{@render leading()}
			<div class="min-w-0 flex-1">{@render children()}</div>
		</div>
		{#if trailing}
			<div class="relative z-10 shrink-0 text-right text-caption text-text-muted tabular-nums">
				{@render trailing()}
			</div>
		{/if}
	{/if}
</a>
