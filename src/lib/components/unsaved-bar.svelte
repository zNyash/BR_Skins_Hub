<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Progress } from "@brskins/ui/primitives/progress";
	import { cn } from "@brskins/ui/utils";
	import { untrack } from "svelte";
	import { expoOut } from "svelte/easing";
	import { prefersReducedMotion } from "svelte/motion";
	import { useGuard } from "$lib/unsaved/context.svelte";

	// Rises from below its bottom gap (bottom-6) and leaves the same way, like a toast: in 300ms, out
	// a little faster, on the site curve (expoOut is cubic-bezier(0.16, 1, 0.3, 1)). `transform`
	// stays free for this: the centering uses Tailwind's separate `translate` property. Reduced
	// motion: a fade only.
	function rise(_node: HTMLElement, { duration }: { duration: number }) {
		const reduce = prefersReducedMotion.current;
		return {
			duration,
			easing: expoOut,
			css: (t: number, u: number) =>
				reduce
					? `opacity: ${t}`
					: `opacity: ${t}; transform: translateY(calc(${u} * (100% + 1.5rem)))`
		};
	}

	// The caller places it: `absolute` inside the dashboard's pane, `fixed` on a page. `reserve`
	// adds room at the end of the page while it shows, so it never covers the last thing on it.
	let { class: className, reserve = false }: { class?: string; reserve?: boolean } = $props();

	const unsaved = useGuard();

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

{#if unsaved.dirty && reserve}
	<!-- The bar's height plus its gap from the bottom (bottom-6). -->
	<div class="h-24" aria-hidden="true"></div>
{/if}
{#if unsaved.dirty}
	<div
		bind:this={bar}
		role="status"
		class={cn(
			"bottom-6 left-1/2 z-40 flex w-[min(640px,calc(100%-48px))] -translate-x-1/2 items-center gap-3 rounded-lg bg-layer-2 p-3 shadow-float",
			className
		)}
		in:rise={{ duration: 300 }}
		out:rise={{ duration: 200 }}
		class:ring-2={unsaved.shaking}
		class:ring-error={unsaved.shaking}
	>
		{#if unsaved.saving}
			{@const status = unsaved.status}
			<div class="flex min-w-0 flex-1 flex-col gap-2">
				<div class="flex items-center gap-2 text-body">
					<span class="truncate"
						>{status ? t(status.label, status.params) : t("profile.unsaved.saving")}…</span
					>
					{#if status?.percent != null}
						<span class="ml-auto text-text-muted tabular-nums">{status.percent}%</span>
					{/if}
				</div>
				{#if status?.percent != null}
					<Progress value={status.percent} />
				{/if}
			</div>
		{:else}
			<p class="flex-1 text-body">{t("profile.unsaved.message")}</p>
		{/if}
		<Button variant="ghost" disabled={unsaved.saving} onclick={() => unsaved.reset()}>
			{t("profile.unsaved.reset")}
		</Button>
		<Button disabled={unsaved.saving} onclick={() => unsaved.save()}>
			{#if unsaved.saving}
				<Icon name="loader-circle" class="animate-spin" />
				{t("profile.unsaved.saving")}
			{:else}
				{t("profile.unsaved.save")}
			{/if}
		</Button>
	</div>
{/if}
