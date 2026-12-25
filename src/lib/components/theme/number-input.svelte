<script lang="ts">
	import { cn } from "@brskins/ui/utils";
	import { Input } from "@brskins/ui/primitives/input";
	import { nudge, scrubber, type ScrubRange } from "@brskins/ui/scrub";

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

	let input = $state<HTMLInputElement | null>(null);
	const range = (): ScrubRange => ({ min, max, step, wrap });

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

	// On commit (blur, Enter) the field is clamped or wrapped and shows what was kept.
	function onchange(event: Event & { currentTarget: HTMLInputElement }) {
		const n = event.currentTarget.valueAsNumber;
		if (Number.isFinite(n)) value = Number(fit(n).toFixed(5));
		event.currentTarget.value = String(value);
	}

	function onkeydown(event: KeyboardEvent) {
		if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
		event.preventDefault();
		value = nudge(value, event.key === "ArrowUp" ? 1 : -1, range(), event);
	}

	// Dragging the field scrubs it; a plain click focuses it for typing. Once focused, presses
	// select text as usual. Touch keeps the plain tap, since a sideways drag there is a scroll.
	const scrub = scrubber({
		range,
		value: () => value,
		onmove: (n) => (value = n),
		onend: (n) => (value = n),
		onclick: () => {
			input?.focus();
			input?.select();
		}
	});
	const scrubbing = (event: PointerEvent) =>
		event.pointerType !== "touch" && document.activeElement !== input;
</script>

<Input
	bind:ref={input}
	type="number"
	aria-label={label}
	{min}
	{max}
	{step}
	{value}
	{oninput}
	{onchange}
	{onkeydown}
	onpointerdown={(event) => scrubbing(event) && scrub.onpointerdown(event)}
	onpointermove={scrub.onpointermove}
	onpointerup={scrub.onpointerup}
	onpointercancel={scrub.onpointercancel}
	class={cn(
		"h-11 w-16 cursor-ew-resize bg-layer-2 px-2 text-body tabular-nums focus:cursor-text min-[900px]:h-8",
		className
	)}
/>
