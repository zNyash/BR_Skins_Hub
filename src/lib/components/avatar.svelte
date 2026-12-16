<script lang="ts">
	import { osuAvatar } from "$lib/osu";
	import * as Avatar from "@brskins/ui/primitives/avatar";

	/** xs: skin card "used by" (24px), sm: list rows (40px), md: editor header (56px), lg: profile header (96px on phones, 128px from sm up). */
	type Size = "xs" | "sm" | "md" | "lg";

	let { osuId, size, alt = "" }: { osuId: number; size: Size; alt?: string } = $props();

	const sizes: Record<Size, string> = {
		xs: "size-6",
		sm: "size-10",
		md: "size-14",
		lg: "size-24 sm:size-32"
	};
</script>

<Avatar.Root class="{sizes[size]} shape-squircle rounded-md bg-layer-3 after:hidden">
	<Avatar.Image src={osuAvatar(osuId)} {alt} class="shape-squircle rounded-md" />
</Avatar.Root>
