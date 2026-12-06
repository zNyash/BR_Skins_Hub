<script lang="ts">
	import { Button } from "@brskins/ui/primitives/button";
	import { untrack } from "svelte";
	import { unsaved } from "../unsaved.svelte";

	let bar = $state<HTMLElement | null>(null);
	// Shakes from before this bar appeared don't count, or it would shake on showing up.
	let seen = untrack(() => unsaved.shakes);

	// The shake runs through the Web Animations API, so every blocked click plays it from the start
	// (re-adding a class within the same frame wouldn't), and the bar's slide-in never replays.
	// Reduced motion: no shake, the red ring alone says it.
	$effect(() => {
		const count = unsaved.shakes;
		if (count === seen) return;
		// Counted even while the bar is hidden, so a stale shake never plays when it next shows.
		seen = count;
		if (!bar) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		bar.animate(
			[
				{ transform: "none" },
				{ transform: "translateX(-8px)", offset: 0.2 },
				{ transform: "translateX(8px)", offset: 0.4 },
				{ transform: "translateX(-8px)", offset: 0.6 },
				{ transform: "translateX(8px)", offset: 0.8 },
				{ transform: "none" }
			],
			{ duration: 600, easing: "ease-in-out" }
		);
	});
</script>

{#if unsaved.dirty}
	<div
		bind:this={bar}
		role="status"
		class="absolute bottom-6 left-1/2 z-40 flex w-[min(640px,calc(100%-48px))] -translate-x-1/2 animate-in items-center gap-3 rounded-lg bg-layer-2 p-3 shadow-float slide-in-from-bottom-4"
		class:ring-2={unsaved.shaking}
		class:ring-error={unsaved.shaking}
	>
		<p class="flex-1 text-body">Careful — you have unsaved changes!</p>
		<Button variant="ghost" disabled={unsaved.saving} onclick={() => unsaved.reset()}>Reset</Button>
		<Button disabled={unsaved.saving} onclick={() => unsaved.save()}>Save changes</Button>
	</div>
{/if}
