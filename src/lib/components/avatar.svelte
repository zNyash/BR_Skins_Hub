<script lang="ts">
	import { fallbackHue, initials } from "$lib/avatar-fallback";
	import { osuAvatar } from "$lib/osu";
	import { Icon } from "@brskins/ui/icon";
	import * as Avatar from "@brskins/ui/primitives/avatar";

	/** xs: skin card "used by" (24px), nav: the navbar's account button (32px), sm: list rows (40px), md: editor header (56px), lg: profile header (96px on phones, 128px from sm up). */
	type Size = "xs" | "nav" | "sm" | "md" | "lg";

	// `name` and `hue` feed the fallback shown while the osu! picture loads or if it fails.
	let {
		osuId,
		size,
		alt = "",
		name,
		hue,
		avatarUrl,
		round = false,
		class: className = ""
	}: {
		osuId: number;
		size: Size;
		alt?: string;
		name?: string | null;
		hue?: number | null;
		/** osu!'s versioned address from the player row, when the caller has it. */
		avatarUrl?: string | null;
		/** A circle instead of the squircle (the skin page's faces and author chips). */
		round?: boolean;
		class?: string;
	} = $props();

	const sizes: Record<Size, string> = {
		xs: "size-6 text-[10px]",
		nav: "size-8 text-xs",
		sm: "size-10 text-base",
		md: "size-14 text-xl",
		lg: "size-24 text-4xl sm:size-32 sm:text-5xl"
	};
	const letters = $derived(initials(name));
	const h = $derived(fallbackHue(hue));
	const shape = $derived(round ? "rounded-full" : "shape-squircle rounded-md");
</script>

<Avatar.Root class="{sizes[size]} {shape} relative bg-layer-3 after:hidden {className}">
	<!-- One solid color in the player's own hue: a dark tone of it, the letters a light one. It stays
	     under the photo, which fades in over it once loaded (and never shows if it fails). -->
	<div
		aria-hidden="true"
		class="absolute inset-0 flex items-center justify-center {shape} text-[length:inherit] font-bold"
		style="background: oklch(40% 0.08 {h}); color: oklch(88% 0.06 {h})"
	>
		{#if letters}{letters}{:else}<Icon name="user-round" class="size-1/2" />{/if}
	</div>
	<Avatar.Image src={osuAvatar(osuId, avatarUrl)} {alt} class="relative {shape} avatar-fade-in" />
</Avatar.Root>
