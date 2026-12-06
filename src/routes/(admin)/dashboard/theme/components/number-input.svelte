<script lang="ts">
	import { cn } from "@brskins/ui/utils";
	import { Input } from "@brskins/ui/primitives/input";

	let {
		value = $bindable(),
		label,
		min,
		max,
		step = 1,
		wrap = false,
		class: className
	}: {
		value: number;
		label: string;
		min: number;
		max: number;
		step?: number;
		/** Wraps into min..max instead of clamping (hue degrees). */
		wrap?: boolean;
		class?: string;
	} = $props();

	function fit(n: number) {
		if (wrap) {
			const span = max - min;
			return ((((n - min) % span) + span) % span) + min;
		}
		return Math.min(max, Math.max(min, n));
	}

	// While typing, only in-range numbers go through, so a half-typed "0.0" never lands.
	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		const n = event.currentTarget.valueAsNumber;
		if (Number.isFinite(n) && n >= min && n <= max) value = n;
	}

	// On commit (blur, Enter, spinner) the field is clamped or wrapped and shows what was kept.
	function onchange(event: Event & { currentTarget: HTMLInputElement }) {
		const n = event.currentTarget.valueAsNumber;
		if (Number.isFinite(n)) value = Number(fit(n).toFixed(4));
		event.currentTarget.value = String(value);
	}
</script>

<Input
	type="number"
	aria-label={label}
	{min}
	{max}
	{step}
	{value}
	{oninput}
	{onchange}
	class={cn("h-11 w-16 bg-layer-2 px-2 text-body tabular-nums min-[900px]:h-8", className)}
/>
