<script module lang="ts">
	import type { Size } from "$lib/setup/setup";
	import type { AreaBox } from "$lib/setup/tablet-graph";

	/** What a layer over the drawing gets. It's placed from the tablet's top-left, in px. */
	export type DiagramLayer = {
		area: AreaBox;
		tablet: Size;
		/** Pixels per mm. */
		scale: number;
		/** The area is bigger than the tablet and drawn as a warning. */
		pastEdge: boolean;
		/** Keeps the drawing at its current scale, so a drag never moves it under the pointer. */
		holdScale: (on: boolean) => void;
	};
</script>

<script lang="ts">
	import { centreCaption, type Setup } from "$lib/setup/setup";
	import {
		areaLabelSpot,
		dotGridOffset,
		dotStep,
		readoutPlacement,
		tabletGraph
	} from "$lib/setup/tablet-graph";
	import { ratioText } from "$lib/setup/tablet-tiles";
	import { t } from "$lib/i18n/t.svelte";
	import { cn } from "@brskins/ui/utils";
	import { onDestroy, type Snippet } from "svelte";

	/** Fills whatever slot it's given and never decides the card's height. */
	let {
		tablet,
		showRatio = false,
		layer,
		class: className = ""
	}: {
		tablet: NonNullable<Setup["tablet"]>;
		/** Adds the area's width-to-height ratio to its size. */
		showRatio?: boolean;
		/** Goes over the tablet, once its full size and an area are known. */
		layer?: Snippet<[DiagramLayer]>;
		class?: string;
	} = $props();

	/** Room kept above the drawing for the tablet's full size, in px. */
	const LABEL_SPACE = 22;
	/** Room around the area's label, in px, before it counts as fitting inside the area. */
	const LABEL_MARGIN = 12;
	const id = $props.id();

	let slotWidth = $state(0);
	let slotHeight = $state(0);
	let sizeLineWidth = $state(0);
	let areaLabelWidth = $state(0);

	const graph = $derived(tabletGraph(tablet));
	const areaName = $derived(
		t("public.setup.area_label", { w: tablet.area_w ?? "", h: tablet.area_h ?? "" })
	);

	/** Pixels per mm, and where the drawing sits in the slot; null until the slot is measured. */
	const fittedLayout = $derived.by(() => {
		if (graph.kind === "none") return null;
		const { bounds } = graph;
		const scale = Math.min(slotWidth / bounds.w, (slotHeight - LABEL_SPACE) / bounds.h);
		if (scale <= 0) return null;
		const width = bounds.w * scale;
		const height = bounds.h * scale;
		const left = (slotWidth - width) / 2;
		const top = LABEL_SPACE + (slotHeight - LABEL_SPACE - height) / 2;
		// Where the tablet's (or the lone area's) 0,0 is, in slot px.
		const originX = left - bounds.x * scale;
		const originY = top - bounds.y * scale;
		return { scale, bounds, left, top, width, height, originX, originY };
	});
	let heldLayout = $state.raw<typeof fittedLayout>(null);
	const layout = $derived(heldLayout ?? fittedLayout);

	function holdScale(on: boolean) {
		heldLayout = on ? fittedLayout : null;
	}

	/** Keeps a label of this width inside the slot. */
	function insideSlot(x: number, width: number) {
		return Math.max(0, Math.min(x, slotWidth - width));
	}

	/** Keeps a label on the tablet when it's narrower than it, so the edge never runs through it. */
	function insideTablet(x: number, width: number) {
		if (!layout || graph.kind !== "full") return x;
		const left = layout.originX + LABEL_MARGIN / 2;
		const right = layout.originX + graph.tablet.w * layout.scale - LABEL_MARGIN / 2;
		if (width > right - left) return x;
		return Math.max(left, Math.min(x, right - width));
	}

	let readout = $state<HTMLElement>();
	let acrossLine = $state<HTMLElement>();
	let downLine = $state<HTMLElement>();
	/** A mouse or pen is over the tablet itself; touch never sets it, so phones don't latch it. */
	let hovering = $state(false);
	let pointer: { x: number; y: number } | null = null;
	let frame = 0;

	// The crosshair is moved with transforms straight on the elements, once per frame, so hovering
	// never repaints the drawing.
	function moveCrosshair() {
		frame = 0;
		if (!pointer || !layout || graph.kind !== "full") return;
		if (!readout || !acrossLine || !downLine) return;
		const { scale } = layout;
		const size = { w: graph.tablet.w * scale, h: graph.tablet.h * scale };
		const x = Math.min(Math.max(pointer.x, 0), size.w);
		const y = Math.min(Math.max(pointer.y, 0), size.h);
		acrossLine.style.transform = `translateY(${y}px)`;
		downLine.style.transform = `translateX(${x}px)`;
		// Written straight to the element, so moving the pointer causes no Svelte update.
		// eslint-disable-next-line svelte/no-dom-manipulating -- the span has no other content
		readout.textContent = `${(x / scale).toFixed(1)}, ${(y / scale).toFixed(1)}\u00a0mm`;
		const label = { w: readout.offsetWidth, h: readout.offsetHeight };
		const spot = readoutPlacement({ x, y }, label, size);
		const shift = spot.alignEnd ? " translateX(-100%)" : "";
		readout.style.transform = `translate(${spot.x}px, ${spot.y}px)${shift}`;
	}

	function trackPointer(event: PointerEvent & { currentTarget: HTMLElement }) {
		if (event.pointerType === "touch") return;
		hovering = true;
		// The box sits exactly on the tablet, so this is measured from the tablet's corner.
		const box = event.currentTarget.getBoundingClientRect();
		pointer = { x: event.clientX - box.left, y: event.clientY - box.top };
		frame ||= requestAnimationFrame(moveCrosshair);
	}

	function stopTracking() {
		hovering = false;
	}

	onDestroy(() => {
		if (frame) cancelAnimationFrame(frame);
	});
</script>

<div class={cn("flex min-h-0 flex-col rounded-md bg-layer-2 p-3", className)}>
	{#if graph.kind === "none"}
		<span class="m-auto text-value-lg text-text-muted">–</span>
	{:else}
		<!-- Everything inside is absolute, so the drawing never sets the slot's size. -->
		<div
			class="relative min-h-0 flex-1"
			bind:clientWidth={slotWidth}
			bind:clientHeight={slotHeight}
		>
			{#if layout}
				{@const { scale, originX, originY } = layout}
				{@const area = graph.area}
				{@const pastEdge = graph.kind === "full" && graph.pastEdge}
				{@const edgeLightsOnHover = graph.kind === "full" && !graph.coversTablet}
				{@const areaTransform = area.rotation
					? `rotate(${area.rotation} ${area.cx} ${area.cy})`
					: undefined}
				<svg
					class="absolute overflow-visible"
					style:left="{layout.left}px"
					style:top="{layout.top}px"
					width={layout.width}
					height={layout.height}
					viewBox="{layout.bounds.x} {layout.bounds.y} {layout.bounds.w} {layout.bounds.h}"
					role="img"
					aria-label={graph.kind === "full" ? `${areaName}. ${centreCaption(tablet, t)}` : areaName}
				>
					{#if graph.kind === "full"}
						{@const full = graph.tablet}
						{@const step = dotStep(scale)}
						{@const dots = dotGridOffset(full, step)}
						{@const inset = 6 / scale}
						{@const arm = 10 / scale}
						{@const right = full.w - inset}
						{@const bottom = full.h - inset}
						<defs>
							<pattern
								id="{id}-dots"
								x={dots.x}
								y={dots.y}
								width={step}
								height={step}
								patternUnits="userSpaceOnUse"
							>
								<circle
									cx={step / 2}
									cy={step / 2}
									r={Math.max(0.3, 1 / scale)}
									class="fill-layer-5"
								/>
							</pattern>
						</defs>
						<g data-full-area={graph.coversTablet || undefined}>
							<rect
								width={full.w}
								height={full.h}
								rx={2 / scale}
								stroke-width="2"
								vector-effect="non-scaling-stroke"
								class={cn(
									"fill-layer-1 stroke-layer-4 transition-[stroke] duration-base ease-[ease]",
									edgeLightsOnHover && hovering && "stroke-player-ring"
								)}
							/>
							<rect width={full.w} height={full.h} fill="url(#{id}-dots)" />
							<path
								d="M{inset + arm} {inset}H{inset}V{inset + arm}M{right -
									arm} {inset}H{right}V{inset + arm}M{inset} {bottom - arm}V{bottom}H{inset +
									arm}M{right} {bottom - arm}V{bottom}H{right - arm}"
								fill="none"
								stroke-width="1.5"
								vector-effect="non-scaling-stroke"
								class={cn(
									"stroke-text-muted transition-[stroke] duration-base ease-[ease]",
									edgeLightsOnHover && hovering && "stroke-player-ring"
								)}
							/>
						</g>
					{/if}
					<g transform={areaTransform}>
						<rect
							x={area.x}
							y={area.y}
							width={area.w}
							height={area.h}
							rx={1 / scale}
							stroke-width="2"
							vector-effect="non-scaling-stroke"
							class={pastEdge
								? "fill-warning/16 stroke-warning"
								: "fill-accent-color/16 stroke-accent-color"}
						/>
						<!-- As OpenTabletDriver does: a corner square that turns with the area. -->
						{#if area.rotation}
							<!-- Further in under a layer, whose corner handle would cover it. -->
							{@const markerInset = (layer ? 6 : 1) / scale}
							<rect
								data-rotation-marker
								x={area.x + markerInset}
								y={area.y + markerInset}
								width={4 / scale}
								height={4 / scale}
								class={pastEdge ? "fill-warning" : "fill-accent-color"}
							/>
						{/if}
					</g>
					{#if pastEdge && graph.kind === "full"}
						{@const { x, y, w, h } = graph.bounds}
						<defs>
							<pattern
								id="{id}-stripes"
								width={8 / scale}
								height={8 / scale}
								patternUnits="userSpaceOnUse"
								patternTransform="rotate(45)"
							>
								<rect width={2 / scale} height={8 / scale} class="fill-warning/35" />
							</pattern>
							<!-- Everything but the tablet, so only the part past its edge is striped. -->
							<clipPath id="{id}-outside">
								<path
									clip-rule="evenodd"
									d="M{x - w} {y - h}h{3 * w}v{3 * h}h{-3 * w}zM0 0h{graph.tablet.w}v{graph.tablet
										.h}h{-graph.tablet.w}z"
								/>
							</clipPath>
						</defs>
						<g clip-path="url(#{id}-outside)">
							<rect
								x={area.x}
								y={area.y}
								width={area.w}
								height={area.h}
								transform={areaTransform}
								fill="url(#{id}-stripes)"
							/>
						</g>
					{/if}
					{#if graph.kind === "full"}
						{@const mark = Math.min(area.w, area.h) * 0.08}
						<path
							d="M{area.cx - mark} {area.cy}H{area.cx + mark}M{area.cx} {area.cy - mark}V{area.cy +
								mark}"
							transform={areaTransform}
							vector-effect="non-scaling-stroke"
							class={cn("opacity-70", pastEdge ? "stroke-warning" : "stroke-accent-color")}
						/>
					{/if}
				</svg>

				<div
					class="absolute flex gap-2.5 text-caption trim whitespace-nowrap tabular-nums"
					style:left="{insideSlot(originX, sizeLineWidth)}px"
					style:top="{layout.top - 17}px"
					bind:clientWidth={sizeLineWidth}
				>
					{#if graph.kind === "full"}
						<span class="text-text">
							<span>{tablet.full_w} × {tablet.full_h}</span><span class="text-text-muted"
								>&nbsp;mm</span
							>
						</span>
						{#if pastEdge}
							<span class="text-warning">{t("public.setup.area_past_edge")}</span>
						{/if}
					{:else}
						<span class="text-text-muted">{t("public.setup.no_full_size")}</span>
					{/if}
				</div>

				{@const limits = { top: LABEL_SPACE - originY, bottom: slotHeight - originY }}
				{@const labelRoom = showRatio ? areaLabelWidth + LABEL_MARGIN : undefined}
				{@const spot = areaLabelSpot(area, scale, limits, labelRoom)}
				{@const wantedX = originX + spot.x - (spot.centred ? areaLabelWidth / 2 : 0)}
				{@const spotX = showRatio ? insideTablet(wantedX, areaLabelWidth) : wantedX}
				<div
					class={cn(
						"absolute text-caption trim whitespace-nowrap tabular-nums",
						pastEdge ? "text-warning" : "text-accent-color"
					)}
					style:left="{insideSlot(spotX, areaLabelWidth)}px"
					style:top="{originY + spot.y}px"
					bind:clientWidth={areaLabelWidth}
				>
					<span>{tablet.area_w} × {tablet.area_h}</span><span>&nbsp;mm</span>
					{#if showRatio}<span data-ratio>· {ratioText(area.w / area.h)}</span>{/if}
				</div>

				{#if graph.kind === "full"}
					<div
						role="presentation"
						class="absolute"
						style:left="{originX}px"
						style:top="{originY}px"
						style:width="{graph.tablet.w * scale}px"
						style:height="{graph.tablet.h * scale}px"
						onpointerenter={trackPointer}
						onpointermove={trackPointer}
						onpointerleave={stopTracking}
					>
						<div
							data-crosshair
							aria-hidden="true"
							class={cn(
								"absolute inset-0 transition-opacity duration-base ease-[ease]",
								hovering && !heldLayout ? "opacity-100" : "opacity-0"
							)}
						>
							<div
								bind:this={acrossLine}
								class="pointer-events-none absolute top-0 left-0 h-px w-full bg-text-muted/50"
							></div>
							<div
								bind:this={downLine}
								class="pointer-events-none absolute top-0 left-0 h-full w-px bg-text-muted/50"
							></div>
							<span
								bind:this={readout}
								data-readout
								class="pointer-events-none absolute top-0 left-0 text-caption whitespace-nowrap text-text tabular-nums [text-shadow:0_0_4px_var(--layer-1),0_0_2px_var(--layer-1)]"
							></span>
						</div>
						{@render layer?.({ area, tablet: graph.tablet, scale, pastEdge, holdScale })}
					</div>
				{/if}
			{/if}
		</div>
	{/if}
</div>
