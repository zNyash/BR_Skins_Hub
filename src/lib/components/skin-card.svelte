<script lang="ts">
	import Icon from "$comp/icon.svelte";
	import RelativeTime from "$comp/relative-time.svelte";
	import ImageCarousel from "$comp/image-carousel.svelte";
	import Popover from "$comp/popover.svelte";
	import Badge from "$comp/ui/badge/badge.svelte";
	import Button from "$comp/ui/button/button.svelte";
	import Separator from "$comp/ui/separator/separator.svelte";
	import type { Doc } from "$convex/_generated/dataModel";
	import { useCopyLink } from "$lib/hooks/copy-link.svelte";
	import { formatDay } from "$lib/dates";
	import { cn } from "$lib/utils";

	/** `hidden`: the player hid this skin from their page; shown dimmed when revealed. */
	let { skin, hidden = false }: { skin: Doc<"skins">; hidden?: boolean } = $props();

	const clipboard = useCopyLink();

	// The name's popover is only for names cut off by the card's width.
	let nameEl = $state<HTMLElement>();
	let nameCut = $state(false);
	$effect(() => {
		const el = nameEl;
		if (!el) return;
		const check = () => (nameCut = el.scrollWidth > el.clientWidth);
		check();
		const observer = new ResizeObserver(check);
		observer.observe(el);
		return () => observer.disconnect();
	});

	/** Dashed accent outline on the text whose popover is showing (hover or keyboard focus). */
	const HOVER_OUTLINE =
		"rounded-none outline-1 outline-offset-2 outline-transparent outline-dashed hover:outline-accent-color focus-visible:outline-accent-color";
</script>

<div
	class="relative flex flex-col items-center justify-center overflow-clip rounded-lg bg-layer-1 ring-accent-color transition-colors duration-fast hover:bg-layer-2"
>
	<div class={cn("w-full", hidden && "brightness-60 grayscale")}>
		<ImageCarousel {skin} />
	</div>

	{#if hidden}
		<Badge
			variant="image"
			title="Hidden by the player"
			class="pointer-events-none absolute top-2 right-2"
		>
			<Icon name="eye-off" />
		</Badge>
	{/if}

	<div class={cn("flex w-full flex-col p-1 px-2 pb-1", hidden && "opacity-60")}>
		<!-- Skin Name -->
		<!-- Only a cut-off name is a button (for its popover): text in a button can't be selected. -->
		{#if nameCut}
			<Popover class="popover-rise px-2 py-1">
				{#snippet trigger(props)}
					<button {...props} type="button" class={cn("w-fit max-w-full text-start", HOVER_OUTLINE)}>
						<p bind:this={nameEl} class="truncate">{skin.name}</p>
					</button>
				{/snippet}
				<p>{skin.name}</p>
			</Popover>
		{:else}
			<p bind:this={nameEl} class="truncate">{skin.name}</p>
		{/if}

		<Separator class="mt-1 mb-2 bg-layer-5" />

		<span class="flex items-center gap-1">
			<!-- Download Count -->
			<span class="flex gap-1">
				<Icon name="arrow-down-to-line" class="size-4 text-text-muted" />
				<p class="text-xs text-text-muted">{skin.download_count}</p>
			</span>

			<!-- Created At -->
			<Popover class="popover-rise px-2 py-1">
				{#snippet trigger(props)}
					<button
						{...props}
						type="button"
						class={cn("ml-auto text-start leading-0", HOVER_OUTLINE)}
					>
						<RelativeTime class="text-xs text-text-muted" timestamp={skin._creationTime} />
					</button>
				{/snippet}
				<p>{formatDay(skin._creationTime)}</p>
			</Popover>

			<Button
				onclick={() => clipboard.copy(`${window.location.origin}/skins/${skin._id}`)}
				variant="ghost"
				size="icon-xs"
				class={clipboard.copied
					? "bg-success/20 text-success hover:bg-success/20 hover:text-success"
					: "text-text-muted"}
			>
				<Icon name={clipboard.copied ? "check" : "copy"} class="size-4" />
			</Button>
		</span>
	</div>
</div>

<style>
	/* The skin card's popovers rise into place: from one popover-height below, fading in, with a
	   quick ease-out. Pure CSS: @starting-style gives the values the popover starts from when the
	   browser opens it. Only the way in is animated; closing stays instant. */
	@media (prefers-reduced-motion: no-preference) {
		:global(.popover-rise:popover-open) {
			transition:
				opacity 150ms cubic-bezier(0.16, 1, 0.3, 1),
				translate 150ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		@starting-style {
			:global(.popover-rise:popover-open) {
				opacity: 0;
				translate: 0 100%;
			}
		}
	}
</style>
