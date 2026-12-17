<script lang="ts">
	import { fallbackHue, initial } from "$lib/avatar-fallback";
	import { osuAvatar } from "$lib/osu";
	import { Icon } from "@brskins/ui/icon";
	import * as Avatar from "@brskins/ui/primitives/avatar";

	/** xs: skin card "used by" (24px), sm: list rows (40px), md: editor header (56px), lg: profile header (96px on phones, 128px from sm up). */
	type Size = "xs" | "sm" | "md" | "lg";

	// `name` and `hue` feed the fallback shown while the osu! picture loads or if it fails.
	let {
		osuId,
		size,
		alt = "",
		name,
		hue,
		round = false,
		class: className = ""
	}: {
		osuId: number;
		size: Size;
		alt?: string;
		name?: string | null;
		hue?: number | null;
		/** A circle instead of the squircle (the skin page's faces and author chips). */
		round?: boolean;
		class?: string;
	} = $props();

	const sizes: Record<Size, string> = {
		xs: "size-6 text-[10px]",
		sm: "size-10 text-base",
		md: "size-14 text-xl",
		lg: "size-24 text-4xl sm:size-32 sm:text-5xl"
	};
	const letter = $derived(initial(name));
	const h = $derived(fallbackHue(hue));
	const shape = $derived(round ? "rounded-full" : "shape-squircle rounded-md");
</script>

<Avatar.Root class="{sizes[size]} {shape} bg-layer-3 after:hidden {className}">
	<Avatar.Image src={osuAvatar(osuId)} {alt} class={shape} />
	<Avatar.Fallback
		class="{shape} font-bold"
		style="background: linear-gradient(135deg, oklch(80% 0.1 {h}), oklch(66% 0.13 {h +
			40})); color: oklch(18% 0.04 {h})"
	>
		{#if letter}{letter}{:else}<Icon name="user-round" class="size-1/2" />{/if}
	</Avatar.Fallback>
</Avatar.Root>
