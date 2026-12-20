<script lang="ts">
	import { clampRgb, inSrgbGamut, oklchToRgb } from "$lib/theme/color";
	import { clampToGamut, SQUARE_C_MAX } from "$lib/theme/picker";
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

	// Drawn small and scaled up: the plane is smooth, so this keeps redraws cheap while dragging.
	const W = 112;
	const H = 80;
	let canvas = $state<HTMLCanvasElement>();
	let frame = 0;

	$effect(() => {
		const hue = h;
		const ctx = canvas?.getContext("2d");
		if (!ctx) return;
		cancelAnimationFrame(frame);
		frame = requestAnimationFrame(() => {
			const image = ctx.createImageData(W, H);
			for (let y = 0; y < H; y++) {
				const ll = 100 - ((y + 0.5) / H) * 100;
				for (let x = 0; x < W; x++) {
					const cc = ((x + 0.5) / W) * SQUARE_C_MAX;
					const i = (y * W + x) * 4;
					let rgb: number[];
					if (inSrgbGamut({ l: ll, c: cc, h: hue }))
						rgb = clampRgb(oklchToRgb({ l: ll, c: cc, h: hue }));
					// Outside sRGB: thin stripes on a dark ground.
					else rgb = (x + y) % 6 < 2 ? [0.2, 0.2, 0.22] : [0.13, 0.13, 0.15];
					image.data[i] = rgb[0] * 255;
					image.data[i + 1] = rgb[1] * 255;
					image.data[i + 2] = rgb[2] * 255;
					image.data[i + 3] = 255;
				}
			}
			ctx.putImageData(image, 0, 0);
		});
		return () => cancelAnimationFrame(frame);
	});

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
	<canvas bind:this={canvas} width={W} height={H} class="size-full" aria-hidden="true"></canvas>
	<span
		class="pointer-events-none absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full shadow-[0_0_0_2px_white,0_0_0_3px_rgb(0_0_0/0.5)]"
		style:left="{(c / SQUARE_C_MAX) * 100}%"
		style:top="{100 - l}%"
	></span>
</div>
