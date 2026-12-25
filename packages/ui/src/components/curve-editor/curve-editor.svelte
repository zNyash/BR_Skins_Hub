<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "@brskins/ui/utils";
	import { Input } from "@brskins/ui/primitives/input";
	import { nudge, scrubber, type ScrubRange } from "@brskins/ui/scrub";

	type Curve = [number, number, number, number];

	let {
		value = $bindable(),
		label,
		yRange = [0, 1],
		samples = [],
		startLabel = "Start handle",
		endLabel = "End handle",
		aspect = 1,
		plotClass,
		fieldsClass,
		fieldClass,
		children,
		class: className,
		ref = $bindable(null),
		...rest
	}: WithElementRef<Omit<HTMLAttributes<HTMLDivElement>, "value">> & {
		value: Curve;
		label: string;
		yRange?: [number, number];
		samples?: number[];
		/** Screen-reader names of the two drag points. */
		startLabel?: string;
		endLabel?: string;
		/** Plot width over height; the plot keeps its 200-unit height and grows wider. */
		aspect?: number;
		plotClass?: string;
		fieldsClass?: string;
		fieldClass?: string;
		/** Goes after the four fields, in the same row. */
		children?: Snippet;
	} = $props();

	const SIZE = 200;
	const WIDTH = $derived(SIZE * aspect);
	const PAD = 24;
	const FIELDS = ["x1", "y1", "x2", "y2"] as const;

	// The plot always shows at least 0..1, and the whole y range when it is wider.
	const yMin = $derived(Math.min(0, yRange[0]));
	const yMax = $derived(Math.max(1, yRange[1]));

	const px = (x: number) => PAD + x * (WIDTH - 2 * PAD);
	const py = (y: number) => SIZE - PAD - ((y - yMin) / (yMax - yMin)) * (SIZE - 2 * PAD);

	const round = (n: number) => Math.round(n * 100) / 100;
	const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

	function set(index: number, n: number) {
		if (Number.isNaN(n)) return;
		const next = [...value] as Curve;
		next[index] = round(index % 2 === 0 ? clamp(n, 0, 1) : clamp(n, yRange[0], yRange[1]));
		value = next;
	}

	// The fields scrub like the theme editor's number fields: drag one sideways, or step it
	// with ArrowUp / ArrowDown. A plain click still focuses it for typing.
	const fieldRange = (i: number): ScrubRange =>
		i % 2 === 0 ? { min: 0, max: 1, step: 0.01 } : { min: yRange[0], max: yRange[1], step: 0.01 };
	const fields = $state<(HTMLInputElement | null)[]>([null, null, null, null]);
	const scrubbers = [0, 1, 2, 3].map((i) =>
		scrubber({
			range: () => fieldRange(i),
			value: () => value[i],
			onmove: (n) => set(i, n),
			onend: (n) => set(i, n),
			onclick: () => {
				fields[i]?.focus();
				fields[i]?.select();
			}
		})
	);
	const scrubbing = (event: PointerEvent, i: number) =>
		event.pointerType !== "touch" && document.activeElement !== fields[i];
	function onfieldkey(event: KeyboardEvent, i: number) {
		if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
		event.preventDefault();
		set(i, nudge(value[i], event.key === "ArrowUp" ? 1 : -1, fieldRange(i), event));
	}

	// Same bisection as the app's bezierY, kept here because the package can't import the app.
	function curveY(x: number): number {
		const [x1, y1, x2, y2] = value;
		const at = (a: number, b: number, t: number) =>
			3 * (1 - t) ** 2 * t * a + 3 * (1 - t) * t ** 2 * b + t ** 3;
		let lo = 0;
		let hi = 1;
		for (let i = 0; i < 30; i++) {
			const mid = (lo + hi) / 2;
			if (at(x1, x2, mid) < x) lo = mid;
			else hi = mid;
		}
		return at(y1, y2, (lo + hi) / 2);
	}

	const path = $derived(
		`M ${px(0)} ${py(0)} C ${px(value[0])} ${py(value[1])}, ${px(value[2])} ${py(value[3])}, ${px(1)} ${py(1)}`
	);

	const HANDLES = [
		{ name: "Start handle", x: 0, y: 1, ax: 0, ay: 1 },
		{ name: "End handle", x: 2, y: 3, ax: 1, ay: 1 }
	] as const;

	function onkeydown(event: KeyboardEvent, xi: number) {
		const step = event.shiftKey ? 0.1 : 0.01;
		const moves: Record<string, [number, number]> = {
			ArrowLeft: [xi, -step],
			ArrowRight: [xi, step],
			ArrowUp: [xi + 1, step],
			ArrowDown: [xi + 1, -step]
		};
		const move = moves[event.key];
		if (!move) return;
		event.preventDefault();
		set(move[0], value[move[0]] + move[1]);
	}

	function drag(event: PointerEvent, xi: number) {
		const svg = (event.currentTarget as SVGElement).ownerSVGElement!;
		const box = svg.getBoundingClientRect();
		const scale = WIDTH / box.width;
		const x = ((event.clientX - box.left) * scale - PAD) / (WIDTH - 2 * PAD);
		const y =
			yMin + ((SIZE - PAD - (event.clientY - box.top) * scale) / (SIZE - 2 * PAD)) * (yMax - yMin);
		const next = [...value] as Curve;
		next[xi] = round(clamp(x, 0, 1));
		next[xi + 1] = round(clamp(y, yRange[0], yRange[1]));
		value = next;
	}

	function onpointerdown(event: PointerEvent) {
		(event.currentTarget as SVGElement).setPointerCapture(event.pointerId);
		(event.currentTarget as SVGElement).focus();
	}

	function onpointermove(event: PointerEvent, xi: number) {
		if ((event.currentTarget as SVGElement).hasPointerCapture(event.pointerId)) drag(event, xi);
	}

	const fmt = (n: number) => n.toFixed(2);
</script>

<div bind:this={ref} {...rest} class={cn("flex items-start gap-3", className)}>
	<svg
		viewBox="0 0 {WIDTH} {SIZE}"
		role="group"
		aria-label={label}
		class={cn("size-40 shrink-0 rounded-md bg-layer-2", plotClass)}
		style:aspect-ratio={aspect}
		style:touch-action="none"
	>
		<g class="stroke-layer-4" stroke-width="1" fill="none">
			{#each [0, 0.25, 0.5, 0.75, 1] as t (t)}
				<line x1={px(t)} y1={py(yMin)} x2={px(t)} y2={py(yMax)} />
				<line
					x1={px(0)}
					y1={py(yMin + t * (yMax - yMin))}
					x2={px(1)}
					y2={py(yMin + t * (yMax - yMin))}
				/>
			{/each}
		</g>
		<line x1={px(0)} y1={py(0)} x2={px(value[0])} y2={py(value[1])} class="stroke-text-muted" />
		<line x1={px(1)} y1={py(1)} x2={px(value[2])} y2={py(value[3])} class="stroke-text-muted" />
		<path d={path} fill="none" stroke-width="2.5" style:stroke="var(--accent-color)" />
		{#each samples as x, i (i)}
			<circle data-sample cx={px(x)} cy={py(curveY(x))} r="2.5" class="fill-text" />
		{/each}
		{#each HANDLES as handle, hi (handle.name)}
			<circle
				role="slider"
				tabindex="0"
				aria-label={hi === 0 ? startLabel : endLabel}
				aria-valuemin={0}
				aria-valuemax={1}
				aria-valuenow={value[handle.x]}
				aria-valuetext="x {fmt(value[handle.x])}, y {fmt(value[handle.y])}"
				cx={px(value[handle.x])}
				cy={py(value[handle.y])}
				r="7"
				stroke-width="2.5"
				class={cn(
					"cursor-grab stroke-accent-color outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color active:cursor-grabbing",
					hi === 0 ? "fill-layer-2" : "fill-accent-color"
				)}
				onkeydown={(e) => onkeydown(e, handle.x)}
				{onpointerdown}
				onpointermove={(e) => onpointermove(e, handle.x)}
			/>
		{/each}
	</svg>
	<div class={cn("grid grid-cols-2 gap-2", fieldsClass)}>
		{#each FIELDS as field, i (field)}
			<Input
				bind:ref={fields[i]}
				type="number"
				step="0.01"
				aria-label="{label} {field}"
				class={cn(
					"h-9 w-20 cursor-ew-resize bg-layer-2 px-2 text-caption focus:cursor-text",
					fieldClass
				)}
				value={value[i]}
				onkeydown={(e) => onfieldkey(e, i)}
				onpointerdown={(e) => scrubbing(e, i) && scrubbers[i].onpointerdown(e)}
				onpointermove={scrubbers[i].onpointermove}
				onpointerup={scrubbers[i].onpointerup}
				onpointercancel={scrubbers[i].onpointercancel}
				oninput={(e) => {
					const n = e.currentTarget.valueAsNumber;
					set(i, n);
					// An out-of-range number leaves value unchanged, so show the clamped one.
					if (!Number.isNaN(n) && (i % 2 === 0 ? n < 0 || n > 1 : n < yRange[0] || n > yRange[1]))
						e.currentTarget.value = String(value[i]);
				}}
			/>
		{/each}
		{@render children?.()}
	</div>
</div>
