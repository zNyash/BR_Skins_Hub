<script lang="ts">
	import type { Snippet } from "svelte";
	import { Icon } from "@brskins/ui/icon";
	import { t } from "$lib/i18n/t.svelte";
	import { getDashboardLayout } from "../context";
	import { EDITOR } from "../dashboard-layout";
	import { resizable } from "../resizable";

	const SWIPE_CLOSE_PX = 120;

	let {
		list,
		editor,
		hasItem,
		empty = false,
		onClose
	}: {
		list: Snippet;
		editor: Snippet;
		hasItem: boolean;
		// The list has nothing at all: its empty state fills the page and the editor pane is hidden.
		empty?: boolean;
		onClose: () => void;
	} = $props();

	const alone = $derived(empty && !hasItem);

	// Keep the context object: its fields are getters and must be read reactively.
	const ctx = getDashboardLayout();

	// The saved width is only the editor's maximum: when the list runs out of room the editor is
	// narrower, and a drag must start from what is on screen.
	let editorWidth = $state<number>();

	let swipePointer = $state(-1);
	let swipeStartY = 0;
	let swipeDy = $state(0);

	function onSwipeStart(event: PointerEvent) {
		if (swipePointer !== -1 || (event.target as HTMLElement).closest("button")) return;
		swipePointer = event.pointerId;
		swipeStartY = event.clientY;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	}

	function onSwipeMove(event: PointerEvent) {
		if (event.pointerId !== swipePointer) return;
		swipeDy = Math.max(0, event.clientY - swipeStartY);
	}

	function onSwipeEnd(event: PointerEvent) {
		if (event.pointerId !== swipePointer) return;
		swipePointer = -1;
		const close = event.type === "pointerup" && swipeDy > SWIPE_CLOSE_PX;
		swipeDy = 0;
		if (close) onClose();
	}
</script>

<!--
	The list's padding matches PageFrame's, so its title starts where every other section's does.
	One tree for both layouts: only classes change when `isDesktop` flips (resizing across 900px),
	so the editor subtree, and the unsaved draft created inside it, is never remounted. The resize
	handle and the drawer chrome are conditional siblings of the editor, not its parents.
-->
<div class={ctx.isDesktop ? "flex h-full" : "h-full"}>
	<div
		class={ctx.isDesktop
			? ["flex min-w-0 flex-col gap-3 py-6 pl-6", alone && "pr-6"]
			: "flex h-full flex-col gap-3 p-4"}
		style:flex={ctx.isDesktop ? "1 0 360px" : undefined}
	>
		{@render list()}
	</div>
	{#if !ctx.isDesktop && hasItem}
		<div class="drawer-overlay fixed inset-0 z-30 bg-overlay" aria-hidden="true"></div>
	{/if}
	<!-- On the phone with nothing open the editor (the "Select a …" page) stays mounted but hidden. -->
	<div
		class={ctx.isDesktop
			? ["relative min-w-[440px] py-6 pr-6 pl-4", alone && "hidden"]
			: [
					"drawer fixed inset-x-0 top-24 bottom-0 z-30 flex-col rounded-t-xl bg-layer-1 shadow-float",
					hasItem ? "flex" : "hidden",
					swipePointer !== -1 && "swiping"
				]}
		style:flex={ctx.isDesktop ? `0 1 ${ctx.layout.editor}px` : undefined}
		style:transform={ctx.isDesktop ? undefined : `translateY(${swipeDy}px)`}
		style:container-type="inline-size"
		role={ctx.isDesktop ? undefined : "dialog"}
		aria-modal={ctx.isDesktop ? undefined : "true"}
		aria-label={ctx.isDesktop ? undefined : t("dashboard.editor")}
		bind:offsetWidth={editorWidth}
	>
		{#if ctx.isDesktop}
			<div
				class="absolute inset-y-0 left-0 w-1 cursor-col-resize before:absolute before:inset-y-0 before:left-0 before:w-[2px] before:bg-accent-color before:opacity-0 hover:before:opacity-100 focus-visible:outline-none focus-visible:before:opacity-100"
				aria-label={t("dashboard.resize_editor")}
				use:resizable={{
					min: EDITOR.min,
					max: EDITOR.max,
					value: Math.min(ctx.layout.editor, editorWidth ?? ctx.layout.editor),
					side: "left",
					onResize: (px) => (ctx.layout.editor = px),
					onCommit: ctx.setEditor
				}}
			></div>
		{:else}
			<div
				class="relative flex h-11 shrink-0 touch-none items-center justify-center"
				role="presentation"
				onpointerdown={onSwipeStart}
				onpointermove={onSwipeMove}
				onpointerup={onSwipeEnd}
				onpointercancel={onSwipeEnd}
			>
				<span class="h-1 w-12 rounded-full bg-layer-4"></span>
				<button
					type="button"
					class="absolute top-0 right-0 flex size-11 items-center justify-center text-text-muted"
					aria-label={t("common.close")}
					onclick={onClose}
				>
					<Icon name="x" class="size-5" />
				</button>
			</div>
		{/if}
		<div class={ctx.isDesktop ? "h-full" : "min-h-0 flex-1"}>
			{@render editor()}
		</div>
	</div>
</div>

<style>
	/* Phone editor: slides up from the bottom edge when an item opens (display none → flex), and
	   the overlay fades in under it. The slide uses `translate`, separate from the swipe's inline
	   `transform`, so dragging the sheet down is untouched. */
	.drawer {
		/* Let go short of closing: it springs back to the top. */
		transition: transform 150ms var(--ease-out);
	}
	.drawer.swiping {
		/* Under the finger: follows it exactly. */
		transition: none;
	}
	:global(:where(html:not([data-reduced-motion]))) .drawer {
		transition:
			translate 250ms var(--ease-drawer),
			transform 150ms var(--ease-out);
	}
	:global(:where(html:not([data-reduced-motion]))) .drawer.swiping {
		transition: translate 250ms var(--ease-drawer);
	}
	@starting-style {
		:global(:where(html:not([data-reduced-motion]))) .drawer {
			translate: 0 100%;
		}
	}
	.drawer-overlay {
		transition: opacity 200ms var(--ease-out);
	}
	@starting-style {
		.drawer-overlay {
			opacity: 0;
		}
	}
</style>
