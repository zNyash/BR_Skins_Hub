<script lang="ts">
	import type { Snippet } from "svelte";
	import { tick } from "svelte";
	import { Input } from "@brskins/ui/primitives/input";
	import { nudge, scrubber, type ScrubRange } from "@brskins/ui/scrub";

	type Phase = "move" | "end";

	let {
		letter,
		label,
		text,
		value,
		range,
		apply,
		children
	}: {
		/** The scrub handle left of the row. */
		letter: string;
		label: string;
		/** What the field shows. */
		text: string;
		/** The field's number, in the same units as `range`. */
		value: number;
		range: ScrubRange;
		apply: (n: number, phase: Phase) => void;
		children: Snippet;
	} = $props();

	let input = $state<HTMLInputElement | null>(null);

	// Kept in step by hand rather than re-created, so arrow keys keep the focus.
	$effect(() => {
		if (input) input.value = text;
	});

	// Typed values apply on Enter or blur, as one step.
	async function onchange(event: Event & { currentTarget: HTMLInputElement }) {
		const el = event.currentTarget;
		const n = parseFloat(el.value.replace(",", "."));
		if (Number.isFinite(n)) apply(n, "end");
		await tick();
		el.value = text;
	}

	function onkeydown(event: KeyboardEvent & { currentTarget: HTMLInputElement }) {
		if (event.key === "Enter") event.currentTarget.blur();
		if (event.key !== "ArrowUp" && event.key !== "ArrowDown") return;
		event.preventDefault();
		apply(nudge(value, event.key === "ArrowUp" ? 1 : -1, range, event), "end");
	}

	// A drag previews live and lands as one step on release.
	const scrub = scrubber({
		range: () => range,
		value: () => value,
		onmove: (n) => apply(n, "move"),
		onend: (n) => apply(n, "end"),
		onclick: () => input?.focus()
	});

	// The field itself scrubs too, like the other number fields: a plain click focuses it and
	// selects the text, and once focused, presses select text as usual. Touch keeps the plain tap.
	const fieldScrub = scrubber({
		range: () => range,
		value: () => value,
		onmove: (n) => apply(n, "move"),
		onend: (n) => apply(n, "end"),
		onclick: () => {
			input?.focus();
			input?.select();
		}
	});
	const scrubbing = (event: PointerEvent) =>
		event.pointerType !== "touch" && document.activeElement !== input;
</script>

<div class="flex items-center gap-2">
	<span
		class="-my-2 -ml-1 w-4 shrink-0 cursor-ew-resize touch-none py-2 pl-1 text-caption text-text-muted select-none"
		aria-hidden="true"
		{...scrub}>{letter}</span
	>
	{@render children()}
	<Input
		bind:ref={input}
		aria-label={label}
		class="h-8 w-16 shrink-0 cursor-ew-resize bg-layer-3 px-2 text-right text-caption tabular-nums focus:cursor-text"
		{onchange}
		{onkeydown}
		onpointerdown={(event) => scrubbing(event) && fieldScrub.onpointerdown(event)}
		onpointermove={fieldScrub.onpointermove}
		onpointerup={fieldScrub.onpointerup}
		onpointercancel={fieldScrub.onpointercancel}
	/>
</div>
