<script lang="ts">
	import { Slider as SliderPrimitive } from "bits-ui";
	import { fmtH, formatOklch } from "$lib/theme/color";
	import { lightnessRange, maxChroma, SQUARE_C_MAX, type Absolute } from "$lib/theme/picker";

	type Kind = "l" | "c" | "h" | "alpha";

	let {
		kind,
		color,
		label,
		onchange
	}: {
		kind: Kind;
		color: Absolute;
		label: string;
		onchange: (value: number, phase: "move" | "end") => void;
	} = $props();

	const RANGES: Record<Kind, { max: number; step: number }> = {
		// Steps as fine as the stored precision, so a value set from outside never snaps.
		l: { max: 100, step: 0.1 },
		c: { max: SQUARE_C_MAX, step: 0.001 },
		h: { max: 360, step: 1 },
		alpha: { max: 1, step: 0.001 }
	};
	const range = $derived(RANGES[kind]);
	const value = $derived(color[kind]);

	const css = (l: number, c: number, h: number, alpha?: number) =>
		formatOklch(l, c, fmtH(h), alpha);

	// The track is painted with the color across its range; what sRGB can't show is left to the
	// stripes underneath. Out-of-gamut parts of L and C are only ever at the ends.
	const STOPS = 24;
	const paint = $derived.by(() => {
		const { l, c, h } = color;
		const at = (t: number) => {
			if (kind === "l") return css(t * 100, c, h);
			if (kind === "c") return css(l, t * SQUARE_C_MAX, h);
			// Each hue at the most chroma it can show here, so the hue track never has gaps.
			const hue = t * 360;
			return css(l, Math.min(c, maxChroma(l, hue)), hue);
		};
		if (kind === "alpha")
			return { gradient: `linear-gradient(to right, transparent, ${css(l, c, h)})` };
		let from = 0;
		let to = 100;
		if (kind === "l") {
			const [lo, hi] = lightnessRange(c, h);
			[from, to] = [lo, hi];
		} else if (kind === "c") {
			to = (maxChroma(l, h) / SQUARE_C_MAX) * 100;
		}
		const stops = Array.from({ length: STOPS + 1 }, (_, i) => {
			const t = (from + ((to - from) * i) / STOPS) / 100;
			return `${at(t)} ${(t * 100).toFixed(1)}%`;
		});
		// Transparent outside the in-gamut part, so the stripes underneath show there.
		const edges = [`transparent ${from}%`, ...stops, `transparent ${to}%`];
		return { gradient: `linear-gradient(to right, ${edges.join(", ")})` };
	});
</script>

<SliderPrimitive.Root
	type="single"
	min={0}
	max={range.max}
	step={range.step}
	{value}
	onValueChange={(v: number) => {
		// The slider also reports a value set from outside; only the user's own moves count.
		if (Math.abs(v - value) > 1e-9) onchange(v, "move");
	}}
	onValueCommit={(v: number) => onchange(v, "end")}
	class="relative flex h-5 w-full touch-none items-center select-none"
>
	{#snippet children({ thumbItems })}
		<span
			class="track absolute inset-0 overflow-hidden rounded-sm"
			class:alpha={kind === "alpha"}
			style:--fill={paint.gradient}
		></span>
		{#each thumbItems as thumb (thumb.index)}
			<SliderPrimitive.Thumb
				index={thumb.index}
				aria-label={label}
				class="block h-6 w-1.5 rounded-xs bg-white shadow-[0_0_0_1px_rgb(0_0_0/0.5)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color"
			/>
		{/each}
	{/snippet}
</SliderPrimitive.Root>

<style>
	.track {
		background:
			var(--fill),
			repeating-linear-gradient(45deg, oklch(30% 0.01 260) 0 2px, oklch(22% 0.01 260) 2px 5px);
	}
	.track.alpha {
		background:
			var(--fill),
			repeating-conic-gradient(oklch(40% 0 0) 0 25%, oklch(28% 0 0) 0 50%) 0 0 / 8px 8px;
	}
</style>
