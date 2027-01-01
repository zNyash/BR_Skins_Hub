<script lang="ts" module>
	// Every showing popover's close-now function, so opening one can close the rest at once.
	// Only read when a popover opens, so it doesn't need to be reactive.
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const showing = new Set<(opening: HTMLElement) => void>();
</script>

<script lang="ts">
	import { tick, type Snippet } from "svelte";
	import { createAttachmentKey } from "svelte/attachments";
	import type { HTMLAttributes } from "svelte/elements";
	import { placePopover, type PopoverAlign } from "./place";
	import { cn, type WithElementRef } from "@brskins/ui/utils";

	const HIDE_DELAY = 120;

	// Hovering shows it, and it hides 120ms after the pointer leaves, so you can move into it.
	// Clicking pins it open; the browser then closes it on an outside click or Escape.
	let {
		trigger,
		children,
		hover = true,
		pin = true,
		openDelay = 400,
		align = "start",
		class: className = "",
		motion = "rise",
		onopen,
		onclose,
		ref = $bindable(null),
		...rest
	}: WithElementRef<Omit<HTMLAttributes<HTMLDivElement>, "children">> & {
		trigger: Snippet<[props: HTMLAttributes<HTMLElement>]>;
		children: Snippet;
		hover?: boolean;
		pin?: boolean;
		/** How long the pointer rests on the trigger before it opens, in ms, so passing over it does
		 *  nothing. Focus, clicks and moving over from another open popover skip it. */
		openDelay?: number;
		motion?: "rise" | "fade";
		/** Line up with the trigger's left edge, or center under it. */
		align?: PopoverAlign;
		onopen?: () => void;
		onclose?: () => void;
	} = $props();

	const id = $props.id();

	let triggerEl: HTMLElement | undefined;
	let popoverEl: HTMLDivElement;
	let open = $state(false);
	let pinned = $state(false);
	let hideTimer: ReturnType<typeof setTimeout> | undefined;
	let showTimer: ReturnType<typeof setTimeout> | undefined;
	// Clicking the trigger of a pinned popover: the browser closes it on mouse-down, then the click
	// would open it again. This timestamp lets that click be ignored.
	let dismissedAt = 0;

	const triggerProps: HTMLAttributes<HTMLElement> = $derived({
		[createAttachmentKey()]: (node: HTMLElement) => {
			triggerEl = node;
		},
		onpointerenter: pointerIn,
		onpointerleave: hoverOut,
		onfocus: focusIn,
		onblur: onfocusout,
		onclick,
		"aria-expanded": pin ? pinned : undefined,
		"data-open": open ? "" : undefined,
		"aria-describedby": hover ? id : undefined
	});

	function place() {
		if (!triggerEl) return;
		const { width, height } = popoverEl.getBoundingClientRect();
		const { top, left } = placePopover(
			triggerEl.getBoundingClientRect(),
			{ width, height },
			{ width: window.innerWidth, height: window.innerHeight },
			align
		);
		popoverEl.style.top = `${top}px`;
		popoverEl.style.left = `${left}px`;
	}

	function show(mode: "manual" | "auto") {
		clearTimeout(hideTimer);
		clearTimeout(showTimer);
		// The browser can't switch a showing popover from hover mode to pinned, so close it first.
		if (mode === "auto" && open) {
			popoverEl.hidePopover();
			open = false;
		}
		popoverEl.popover = mode;
		if (!open) {
			for (const closeNow of showing) closeNow(popoverEl);
			popoverEl.showPopover();
			open = true;
			onopen?.();
		}
		pinned = mode === "auto";
		// Content only mounts while open (so a closed popover loads nothing), so measure after it renders.
		tick().then(place);
	}

	function hoverIn() {
		if (hover && !pinned) show("manual");
	}

	// Only keyboard focus opens it. Focus that comes back after a mouse or tap (a dialog closing
	// returns it to its trigger) has no pointer resting there to close it again.
	function focusIn() {
		if (triggerEl?.matches(":focus-visible")) hoverIn();
	}

	function pointerIn() {
		if (!hover || pinned || open || showing.size > 0) return hoverIn();
		clearTimeout(showTimer);
		if (openDelay > 0) showTimer = setTimeout(hoverIn, openDelay);
		else hoverIn();
	}

	function hoverOut() {
		clearTimeout(showTimer);
		if (!hover || pinned) return;
		clearTimeout(hideTimer);
		hideTimer = setTimeout(() => open && popoverEl.hidePopover(), HIDE_DELAY);
	}

	// A click on a trigger that can't pin does something else, often opening a dialog, and a
	// popover (top layer) would sit on top of it.
	function dismiss() {
		clearTimeout(showTimer);
		if (open) popoverEl.hidePopover();
	}

	function onfocusout(event: FocusEvent) {
		const next = event.relatedTarget as Node | null;
		if (next && (popoverEl.contains(next) || triggerEl?.contains(next))) return;
		hoverOut();
	}

	function onclick() {
		if (!pin) return dismiss();
		if (performance.now() - dismissedAt < 300) return;
		if (pinned) popoverEl.hidePopover();
		else show("auto");
	}

	function onbeforetoggle(event: ToggleEvent) {
		if (event.newState === "closed" && pinned) dismissedAt = performance.now();
	}

	function ontoggle(event: ToggleEvent) {
		if (event.newState !== "closed" || popoverEl.matches(":popover-open")) return;
		open = false;
		pinned = false;
		popoverEl.popover = "manual";
		onclose?.();
	}

	$effect(() => {
		if (!open) return;
		// Skips its hide delay. Leaves open a popover that holds the one opening.
		const closeNow = (opening: HTMLElement) => {
			if (popoverEl.contains(opening)) return;
			clearTimeout(hideTimer);
			popoverEl.hidePopover();
		};
		showing.add(closeNow);
		return () => showing.delete(closeNow);
	});

	$effect(() => {
		if (!open || pinned) return;
		// A pinned popover closes on Escape by itself; a hover one needs this.
		const onkeydown = (event: KeyboardEvent) => event.key === "Escape" && popoverEl.hidePopover();
		document.addEventListener("keydown", onkeydown);
		return () => document.removeEventListener("keydown", onkeydown);
	});

	$effect(() => {
		if (!open) return;
		window.addEventListener("scroll", place, { capture: true, passive: true });
		window.addEventListener("resize", place);
		return () => {
			window.removeEventListener("scroll", place, { capture: true });
			window.removeEventListener("resize", place);
		};
	});

	$effect(() => () => clearTimeout(showTimer));
</script>

{@render trigger(triggerProps)}

<div
	{...rest}
	bind:this={ref}
	{@attach (node) => {
		popoverEl = node;
	}}
	{id}
	popover="manual"
	data-motion={motion}
	role={pin ? "dialog" : "tooltip"}
	class={cn(
		"fixed inset-auto m-0 rounded-md bg-layer-2 text-text shadow-float",
		className,
		// Without this, a class like `flex` keeps a closed popover on the page as an empty box.
		"[&:not(:popover-open)]:hidden"
	)}
	onpointerenter={() => clearTimeout(hideTimer)}
	onpointerleave={hoverOut}
	onfocusin={() => clearTimeout(hideTimer)}
	{onfocusout}
	{onbeforetoggle}
	{ontoggle}
>
	{#if open}
		{@render children()}
	{/if}
</div>

<style>
	:global(:where(html:not([data-reduced-motion]))) [popover]:popover-open {
		transition:
			opacity 150ms var(--ease-out),
			translate 150ms var(--ease-out);
	}

	@starting-style {
		:global(:where(html:not([data-reduced-motion]))) [data-motion="rise"]:popover-open {
			opacity: 0;
			translate: 0 100%;
		}

		:global(:where(html:not([data-reduced-motion]))) [data-motion="fade"]:popover-open {
			opacity: 0;
		}
	}
</style>
