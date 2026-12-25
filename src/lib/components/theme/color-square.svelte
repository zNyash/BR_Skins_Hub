<script lang="ts">
	import { createChartRenderer, type ChartRenderer } from "@colordx/gpu";
	import { clampRgb, oklchToRgb } from "$lib/theme/color";
	import { clampToGamut, maxChroma, SQUARE_C_MAX } from "$lib/theme/picker";
	import { cn } from "@brskins/ui/utils";

	let {
		l,
		c,
		h,
		label,
		onchange,
		class: className
	}: {
		l: number;
		c: number;
		/** Hue in degrees. */
		h: number;
		label: string;
		onchange: (next: { l: number; c: number }, phase: "move" | "end") => void;
		class?: string;
	} = $props();

	// The GPU draws the plane at the screen's real resolution, edge included, fast enough to
	// repaint every frame of a hue drag. Without WebGL2 the CPU draws a small copy (the inside is
	// smooth, so stretching it is fine) and clips it to the exact edge at full resolution.
	// Outside sRGB the canvas is transparent: the stripes are the CSS background under it.
	const SMALL_W = 112;
	const SMALL_H = 80;
	const EDGE: [number, number, number, number] = [1, 1, 1, 0.55];
	let canvas = $state<HTMLCanvasElement>();
	let size = $state({ w: 0, h: 0 });
	let gpu: ChartRenderer | null | undefined;
	let frame = 0;

	$effect(() => {
		const el = canvas;
		if (!el) return;
		const observer = new ResizeObserver(() => {
			const dpr = Math.ceil(window.devicePixelRatio || 1);
			const rect = el.getBoundingClientRect();
			size = { w: Math.round(rect.width * dpr), h: Math.round(rect.height * dpr) };
		});
		observer.observe(el);
		return () => {
			observer.disconnect();
			gpu?.destroy();
			gpu = undefined;
		};
	});

	$effect(() => {
		const hue = h;
		const { w, h: height } = size;
		const el = canvas;
		if (!el || w === 0 || height === 0) return;
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => {
			if (el.width !== w || el.height !== height) {
				el.width = w;
				el.height = height;
			}
			if (gpu === undefined) gpu = createChartRenderer(el, { model: "oklch" });
			const dpr = Math.ceil(window.devicePixelRatio || 1);
			const painted = gpu?.paint({
				plane: "cl",
				transpose: true,
				value: hue,
				xMax: 1,
				yMax: SQUARE_C_MAX,
				gamuts: [{ space: "srgb", fill: true, border: EDGE }],
				borderWidth: dpr
			});
			if (!painted) paintOnCpu(el, hue, dpr);
		});
		return () => cancelAnimationFrame(frame);
	});

	function paintOnCpu(el: HTMLCanvasElement, hue: number, dpr: number) {
		const ctx = el.getContext("2d");
		if (!ctx) return;
		const small = new OffscreenCanvas(SMALL_W, SMALL_H);
		const sctx = small.getContext("2d");
		if (!sctx) return;
		const image = sctx.createImageData(SMALL_W, SMALL_H);
		for (let y = 0; y < SMALL_H; y++) {
			const ll = 100 - ((y + 0.5) / SMALL_H) * 100;
			for (let x = 0; x < SMALL_W; x++) {
				// Past the edge too, so the stretched copy has no dark seam under the clip.
				const rgb = clampRgb(
					oklchToRgb({ l: ll, c: ((x + 0.5) / SMALL_W) * SQUARE_C_MAX, h: hue })
				);
				const i = (y * SMALL_W + x) * 4;
				image.data[i] = rgb[0] * 255;
				image.data[i + 1] = rgb[1] * 255;
				image.data[i + 2] = rgb[2] * 255;
				image.data[i + 3] = 255;
			}
		}
		sctx.putImageData(image, 0, 0);

		// The edge, one point per device pixel row.
		const edge = new Path2D();
		for (let y = 0; y <= el.height; y++) {
			const x = (maxChroma(100 - (y / el.height) * 100, hue) / SQUARE_C_MAX) * el.width;
			if (y === 0) edge.moveTo(x, y);
			else edge.lineTo(x, y);
		}
		const area = new Path2D(edge);
		area.lineTo(0, el.height);
		area.lineTo(0, 0);
		area.closePath();

		ctx.clearRect(0, 0, el.width, el.height);
		ctx.save();
		ctx.clip(area);
		ctx.imageSmoothingQuality = "high";
		ctx.drawImage(small, 0, 0, el.width, el.height);
		ctx.restore();
		ctx.strokeStyle = `rgb(255 255 255 / ${EDGE[3]})`;
		ctx.lineWidth = dpr;
		ctx.stroke(edge);
	}

	const round = (n: number, d: number) => Number(n.toFixed(d));

	function emit(next: { l: number; c: number }, phase: "move" | "end") {
		const fit = clampToGamut({
			l: Math.min(100, Math.max(0, next.l)),
			c: Math.min(SQUARE_C_MAX, Math.max(0, next.c)),
			h
		});
		onchange({ l: round(fit.l, 1), c: round(fit.c, 3) }, phase);
	}

	function fromPointer(event: PointerEvent, phase: "move" | "end") {
		const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
		const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
		const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height));
		emit({ l: 100 - y * 100, c: x * SQUARE_C_MAX }, phase);
	}

	let dragging = false;

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0) return;
		dragging = true;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		fromPointer(event, "move");
	}
	function onpointermove(event: PointerEvent) {
		if (dragging) fromPointer(event, "move");
	}
	function onpointerup(event: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		fromPointer(event, "end");
	}

	function onkeydown(event: KeyboardEvent) {
		const big = event.shiftKey ? 10 : 1;
		const moves: Record<string, [number, number]> = {
			ArrowUp: [1, 0],
			ArrowDown: [-1, 0],
			ArrowRight: [0, 0.005],
			ArrowLeft: [0, -0.005]
		};
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		emit({ l: l + move[0] * big, c: c + move[1] * big }, "end");
	}
</script>

<div
	role="slider"
	tabindex="0"
	aria-label={label}
	aria-valuemin={0}
	aria-valuemax={100}
	aria-valuenow={l}
	aria-valuetext={`L ${l}, C ${c}`}
	class={cn(
		"relative aspect-[7/5] w-full cursor-crosshair touch-none overflow-hidden rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color",
		className
	)}
	{onpointerdown}
	{onpointermove}
	{onpointerup}
	onpointercancel={onpointerup}
	{onkeydown}
>
	<!-- Outside sRGB: the stripes show through the canvas. -->
	<div class="stripes absolute inset-0" aria-hidden="true"></div>
	<canvas bind:this={canvas} class="relative size-full" aria-hidden="true"></canvas>
	<span
		class="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_white,0_0_0_3px_rgb(0_0_0/0.5)]"
		style:left="{(c / SQUARE_C_MAX) * 100}%"
		style:top="{100 - l}%"
	></span>
</div>

<style>
	.stripes {
		background: repeating-linear-gradient(135deg, var(--layer-2) 0 2px, var(--crust) 2px 6px);
	}
</style>
