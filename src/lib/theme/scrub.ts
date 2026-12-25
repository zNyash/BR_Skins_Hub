// Figma-style number fields: drag left or right to scrub the value, ArrowUp / ArrowDown to step it.
// Shift steps 10× as far; Alt takes the field's fine step, when it has one.

export type ScrubRange = {
	min: number;
	max: number;
	step: number;
	/** The Alt step; without one, Alt does nothing. */
	fine?: number;
	/** Wraps into min..max instead of clamping (hue degrees). */
	wrap?: boolean;
	/** Pointer travel for one step. */
	pxPerStep?: number;
};

export type Modifiers = { shiftKey: boolean; altKey: boolean };

/** A press only becomes a scrub after this much travel, so plain clicks still focus the field. */
export const DRAG_THRESHOLD = 3;
const PX_PER_STEP = 2;

export function stepFor(range: ScrubRange, mods: Modifiers) {
	const base = mods.altKey && range.fine ? range.fine : range.step;
	return mods.shiftKey ? base * 10 : base;
}

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

/** Clamps or wraps into the range, rounded to the finest step's decimals. */
export function fitRange(n: number, range: ScrubRange) {
	const { min, max } = range;
	let v: number;
	if (range.wrap) {
		const span = max - min;
		v = ((((n - min) % span) + span) % span) + min;
	} else v = Math.min(max, Math.max(min, n));
	return Number(v.toFixed(decimals(range.fine ?? range.step)));
}

/** One ArrowUp (+1) or ArrowDown (-1) press. */
export function nudge(value: number, dir: 1 | -1, range: ScrubRange, mods: Modifiers) {
	return fitRange(value + dir * stepFor(range, mods), range);
}

export type ScrubState = { value: number; rest: number };

/**
 * Moves the value by whole steps for `dx` more px of travel, keeping the leftover px, so
 * pressing or releasing a modifier mid-drag changes the speed without jumping.
 */
export function scrub(state: ScrubState, dx: number, range: ScrubRange, mods: Modifiers) {
	const px = range.pxPerStep ?? PX_PER_STEP;
	const travel = state.rest + dx;
	const steps = Math.trunc(travel / px);
	return {
		value: steps === 0 ? state.value : fitRange(state.value + steps * stepFor(range, mods), range),
		rest: travel - steps * px
	};
}

/**
 * Pointer handlers for a scrub handle. `onmove` gets each value while dragging and `onend`
 * the last one on release (only if it changed); `onclick` runs instead when the press never passed the threshold.
 */
export function scrubber(opts: {
	range: () => ScrubRange;
	value: () => number;
	onmove: (n: number) => void;
	onend: (n: number) => void;
	onclick?: () => void;
}) {
	let pointer: number | null = null;
	let startX = 0;
	let lastX = 0;
	let dragging = false;
	let moved = false;
	let state: ScrubState = { value: 0, rest: 0 };

	function finish(event: PointerEvent) {
		if (event.pointerId !== pointer) return;
		pointer = null;
		document.body.style.removeProperty("cursor");
		if (moved) opts.onend(state.value);
		else if (!dragging && event.type === "pointerup") opts.onclick?.();
		dragging = false;
	}

	return {
		onpointerdown(event: PointerEvent) {
			if (event.button !== 0 || pointer !== null) return;
			// Keeps focus and text selection where they are until we know it's a click.
			event.preventDefault();
			pointer = event.pointerId;
			startX = lastX = event.clientX;
			dragging = moved = false;
			state = { value: opts.value(), rest: 0 };
			(event.currentTarget as Element).setPointerCapture(event.pointerId);
		},
		onpointermove(event: PointerEvent) {
			if (event.pointerId !== pointer) return;
			if (!dragging) {
				if (Math.abs(event.clientX - startX) < DRAG_THRESHOLD) return;
				dragging = true;
				lastX = startX;
				document.body.style.cursor = "ew-resize";
			}
			const next = scrub(state, event.clientX - lastX, opts.range(), event);
			lastX = event.clientX;
			if (next.value !== state.value) {
				moved = true;
				opts.onmove(next.value);
			}
			state = next;
		},
		onpointerup: finish,
		onpointercancel: finish
	};
}
