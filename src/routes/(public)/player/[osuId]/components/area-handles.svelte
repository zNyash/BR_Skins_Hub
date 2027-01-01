<script lang="ts">
	import {
		moveArea,
		nudgeArea,
		resizeArea,
		resizeCursor,
		type AreaChange,
		type Corner
	} from "$lib/setup/area-drag";
	import type { Point, Size } from "$lib/setup/setup";
	import type { AreaBox } from "$lib/setup/tablet-graph";
	import { cn } from "@brskins/ui/utils";

	// The area on the tablet drawing, made draggable: inside it moves, a corner resizes. It keeps
	// nothing of its own, every change goes to the editor, which draws the area again.
	let {
		area,
		tablet,
		scale,
		pastEdge = false,
		ratio,
		name,
		position,
		selected = $bindable(false),
		onstart,
		onchange,
		onend,
		onnudge
	}: {
		area: AreaBox;
		tablet: Size;
		/** Pixels per mm. */
		scale: number;
		/** The area is drawn as a warning, so its handles are too. */
		pastEdge?: boolean;
		/** The proportions a corner keeps; null resizes freely, unless Shift is held. */
		ratio: number | null;
		/** The area's name for screen readers. */
		name: string;
		/** Where it is, in words, for screen readers. */
		position: string;
		/** On touch, the area only drags once it was tapped, so scrolling over it never moves it. */
		selected?: boolean;
		onstart: () => void;
		onchange: (change: AreaChange) => void;
		/** Cancelled: put the area back as it was at `onstart`. */
		onend: (cancelled: boolean) => void;
		onnudge: (change: AreaChange) => void;
	} = $props();

	/** A press becomes a drag after this much travel, in px, so a click changes nothing. */
	const DRAG_THRESHOLD = 3;
	const NUDGE = 0.1;
	const BIG_NUDGE = 1;

	const CORNERS: Corner[] = [
		{ x: -1, y: -1 },
		{ x: 1, y: -1 },
		{ x: -1, y: 1 },
		{ x: 1, y: 1 }
	];
	const ARROWS: Record<string, Point> = {
		ArrowLeft: { x: -1, y: 0 },
		ArrowRight: { x: 1, y: 0 },
		ArrowUp: { x: 0, y: -1 },
		ArrowDown: { x: 0, y: 1 }
	};

	type Press = {
		pointerId: number;
		/** Null moves the area. */
		corner: Corner | null;
		from: Point;
		at: Point;
		start: AreaBox;
		dragging: boolean;
	};
	let press: Press | null = null;
	let root = $state<HTMLElement>();

	function startPress(event: PointerEvent, corner: Corner | null) {
		if (event.button !== 0 || press) return;
		if (event.pointerType === "touch" && !selected) return;
		// The corners sit inside the area, whose own press would move it.
		event.stopPropagation();
		// Keeps a drag from selecting the page's text. Focus is then given by hand.
		event.preventDefault();
		root?.focus({ preventScroll: true });
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		const at = { x: event.clientX, y: event.clientY };
		press = {
			pointerId: event.pointerId,
			corner,
			from: at,
			at,
			start: { ...area },
			dragging: false
		};
	}

	function drag(keepProportions: boolean) {
		if (!press?.dragging) return;
		const { start, corner, from, at } = press;
		const by = { x: (at.x - from.x) / scale, y: (at.y - from.y) / scale };
		if (!corner) return onchange(moveArea(start, by, tablet));
		const keptRatio = ratio ?? (keepProportions ? start.w / start.h : null);
		onchange(resizeArea(start, corner, by, tablet, keptRatio));
	}

	function followPointer(event: PointerEvent) {
		if (event.pointerId !== press?.pointerId) return;
		press.at = { x: event.clientX, y: event.clientY };
		if (!press.dragging) {
			const travel = Math.hypot(press.at.x - press.from.x, press.at.y - press.from.y);
			if (travel < DRAG_THRESHOLD) return;
			press.dragging = true;
			onstart();
		}
		drag(event.shiftKey);
	}

	function endPress(cancelled: boolean) {
		const wasDragging = press?.dragging;
		press = null;
		if (wasDragging) onend(cancelled);
	}

	function stopFollowing(event: PointerEvent, cancelled: boolean) {
		if (event.pointerId === press?.pointerId) endPress(cancelled);
	}

	// Shift and Esc work in the middle of a drag, without waiting for the pointer to move.
	function onDragKey(event: KeyboardEvent) {
		if (!press?.dragging) return;
		if (event.key === "Shift") drag(event.type === "keydown");
		if (event.key !== "Escape" || event.type !== "keydown") return;
		event.preventDefault();
		event.stopPropagation();
		endPress(true);
	}

	function onArrow(event: KeyboardEvent) {
		const direction = ARROWS[event.key];
		if (!direction || press || event.ctrlKey || event.metaKey || event.altKey) return;
		event.preventDefault();
		const step = event.shiftKey ? BIG_NUDGE : NUDGE;
		onnudge(nudgeArea(area, { x: direction.x * step, y: direction.y * step }, tablet));
	}

	function deselectOutside(event: PointerEvent) {
		if (selected && !root?.contains(event.target as Node)) selected = false;
	}
</script>

<svelte:window
	onkeydowncapture={onDragKey}
	onkeyupcapture={onDragKey}
	onpointerdowncapture={deselectOutside}
/>

<!-- "application": screen readers hand the arrow keys over instead of reading with them. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	bind:this={root}
	role="application"
	tabindex="0"
	aria-label={name}
	data-area
	class={cn(
		"group/area absolute cursor-move rounded-xs select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color",
		selected && "touch-none"
	)}
	style:left="{(area.cx - area.w / 2) * scale}px"
	style:top="{(area.cy - area.h / 2) * scale}px"
	style:width="{area.w * scale}px"
	style:height="{area.h * scale}px"
	style:rotate="{area.rotation}deg"
	onclick={() => (selected = true)}
	onkeydown={onArrow}
	onpointerenter={(e) => {
		// A pen hovers before it touches: ready by then, or the browser would scroll instead.
		if (e.pointerType === "pen") selected = true;
	}}
	onpointerdown={(e) => startPress(e, null)}
	onpointermove={followPointer}
	onpointerup={(e) => stopFollowing(e, false)}
	onpointercancel={(e) => stopFollowing(e, true)}
	onlostpointercapture={(e) => stopFollowing(e, true)}
>
	{#each CORNERS as corner (`${corner.x},${corner.y}`)}
		<!-- Mostly outside the area, so a small one can still be grabbed in its middle. -->
		<div
			aria-hidden="true"
			data-corner="{corner.x},{corner.y}"
			class={cn(
				"absolute size-6 pointer-coarse:size-11",
				corner.x < 0 ? "-left-4.5 pointer-coarse:-left-9" : "-right-4.5 pointer-coarse:-right-9",
				corner.y < 0 ? "-top-4.5 pointer-coarse:-top-9" : "-bottom-4.5 pointer-coarse:-bottom-9"
			)}
			style:cursor={resizeCursor(corner, area.rotation)}
			onpointerdown={(e) => startPress(e, corner)}
		></div>
		<span
			aria-hidden="true"
			class={cn(
				"pointer-events-none absolute size-2 border border-layer-1",
				pastEdge ? "bg-warning" : "bg-accent-color",
				corner.x < 0 ? "-left-1" : "-right-1",
				corner.y < 0 ? "-top-1" : "-bottom-1",
				!selected && "pointer-coarse:opacity-50"
			)}
		></span>
	{/each}
</div>
<!-- Always there and empty at first, so what an arrow key did is read out. -->
<span class="sr-only" role="status">{position}</span>
