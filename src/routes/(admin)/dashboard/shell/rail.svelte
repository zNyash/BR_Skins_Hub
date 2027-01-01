<script lang="ts">
	import { afterNavigate } from "$app/navigation";
	import { page } from "$app/state";
	import { MediaQuery } from "svelte/reactivity";
	import { untrack } from "svelte";
	import { t } from "$lib/i18n/t.svelte";
	import Wordmark from "$comp/wordmark.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { resizable } from "../resizable";
	import { groupOf, navTree, type GroupId, type SectionId } from "../sections";
	import { HoverIntent } from "./hover-intent";
	import NavList from "./nav-list.svelte";
	import ProfileRow from "./profile-row.svelte";

	const RAIL_PX = 64;

	let {
		pinned,
		canPin,
		width,
		min,
		max,
		playerCount,
		skinCount,
		deviceCount,
		pending,
		onResize,
		onCommit,
		onTogglePin
	}: {
		pinned: boolean;
		/** Wide enough to keep the rail open (pinning only shows from 1200px). */
		canPin: boolean;
		width: number;
		min: number;
		max: number;
		playerCount: number;
		skinCount: number;
		deviceCount: number;
		/** Waiting work by section, for the pills. */
		pending: Partial<Record<SectionId, number>>;
		onResize: (px: number) => void;
		onCommit: (px: number | null) => void;
		onTogglePin: () => void;
	} = $props();

	const user = $derived(page.data.user);
	const tree = $derived(navTree(user?.role, user?.translator));
	const counts: Partial<Record<SectionId, number>> = $derived({
		players: playerCount,
		skins: skinCount,
		devices: deviceCount
	});

	// The group of the page you're on opens on each navigation; one opened by hand stays until then.
	let open = $state<GroupId | "">(untrack(() => groupOf(page.url.pathname) ?? "content"));
	$effect(() => {
		const path = page.url.pathname;
		untrack(() => (open = groupOf(path) ?? "content"));
	});

	// The collapsed rail grows over the page after the pointer rests on it, or on keyboard focus.
	let grown = $state(false);
	let menuOpen = $state(false);
	let inboxOpen = $state(false);
	let panel = $state<HTMLElement>();
	const intent = new HoverIntent((v) => (grown = v));
	const hover = new MediaQuery("(hover: hover) and (pointer: fine)", true);
	$effect(() => intent.hold(menuOpen || inboxOpen));
	// A grown rail folds after you pick a page, or tap outside it (touch has no pointer leave).
	afterNavigate(() => {
		if (!pinned) intent.reset();
	});
	$effect(() => {
		if (!grown || pinned) return;
		const outside = (event: PointerEvent) => {
			const target = event.target as Element;
			if (
				!panel?.contains(target) &&
				!target.closest("[data-slot=dropdown-menu-content], [popover]")
			)
				intent.reset();
		};
		document.addEventListener("pointerdown", outside);
		return () => document.removeEventListener("pointerdown", outside);
	});
	// Pinning or unpinning is instant, so the rail never animates under a keyboard shortcut.
	let instant = $state(false);
	$effect(() => {
		void pinned;
		untrack(() => {
			instant = true;
			intent.reset();
		});
		const frame = requestAnimationFrame(() => (instant = false));
		return () => cancelAnimationFrame(frame);
	});

	const compact = $derived(!pinned && !grown);
	const floating = $derived(!pinned && grown);

	const pointer = (fn: () => void) => () => {
		if (!pinned && hover.current) fn();
	};
	// Only keyboard focus grows it; a mouse click also focuses the button it hits.
	function onfocusin(event: FocusEvent) {
		if (!pinned && (event.target as Element).matches(":focus-visible")) intent.focus(true);
	}
	function onfocusout(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (!pinned && !(next && (event.currentTarget as Node).contains(next))) intent.focus(false);
	}
	// A group icon on the collapsed rail grows the rail instead of folding the group.
	function onclickcapture(event: MouseEvent) {
		if (!compact) return;
		if ((event.target as Element).closest("[data-slot=accordion-trigger]")) {
			event.preventDefault();
			event.stopPropagation();
			intent.grow();
		}
	}

	const fade = $derived(
		cn(
			"transition-opacity ease-out motion-reduce:transition-none",
			compact ? "pointer-events-none opacity-0 duration-fast" : "opacity-100 delay-60 duration-base"
		)
	);

	function panelWidth(): string {
		if (pinned) return "100%";
		if (floating) return `${width}px`;
		return `${RAIL_PX}px`;
	}
</script>

<!-- The placeholder keeps the page from moving; the panel inside grows over it. -->
<!-- Pinned only shows from 1200px; CSS sets that width so the first paint matches. It's a <style>
     and not a Tailwind class, so the public pages don't load that breakpoint. -->
<div class={["relative z-20 w-16 shrink-0", pinned && "pinned"]} style:--rail-w="{width}px">
	<nav
		bind:this={panel}
		aria-label={t("dashboard.title")}
		class={cn(
			"absolute inset-y-0 left-0 flex flex-col gap-1 overflow-hidden bg-layer-1 p-2 ease-[cubic-bezier(0.23,1,0.32,1)] motion-reduce:transition-none",
			instant ? "transition-none" : "transition-[width,box-shadow]",
			floating ? "shadow-float duration-200" : "duration-150"
		)}
		style:width={panelWidth()}
		onpointermove={pointer(() => intent.move())}
		onpointerleave={pointer(() => intent.leave())}
		{onfocusin}
		{onfocusout}
		{onclickcapture}
	>
		<div class="flex h-12 shrink-0 items-center gap-2 pr-1 pl-3.5">
			<Wordmark class="min-w-0 flex-1" nameClass={fade} />
			{#if canPin}
				<button
					type="button"
					class={cn(
						"flex size-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color",
						fade
					)}
					aria-pressed={!pinned}
					aria-label={pinned ? t("dashboard.rail.collapse") : t("dashboard.rail.expand")}
					title="{pinned ? t('dashboard.rail.collapse') : t('dashboard.rail.expand')} (Ctrl+B)"
					onclick={onTogglePin}
				>
					<Icon name="panel-left" class="size-5" />
				</button>
			{/if}
		</div>

		<div class="-mx-2 min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-2 [scrollbar-width:none]">
			<NavList {tree} bind:open {counts} {pending} {compact} />
		</div>

		{#if user}
			<div class="shrink-0 border-t border-layer-2 pt-1">
				<ProfileRow {user} {compact} bind:menuOpen bind:inboxOpen />
			</div>
		{/if}

		{#if pinned}
			<div
				class="absolute inset-y-0 right-0 w-1 cursor-col-resize before:absolute before:inset-y-0 before:right-0 before:w-[2px] before:bg-accent-color before:opacity-0 hover:before:opacity-100 focus-visible:outline-none focus-visible:before:opacity-100"
				aria-label={t("dashboard.rail.resize")}
				use:resizable={{ min, max, value: width, side: "right", onResize, onCommit }}
			></div>
		{/if}
	</nav>
</div>

<style>
	@media (width >= 1200px) {
		.pinned {
			width: var(--rail-w);
		}
	}
</style>
