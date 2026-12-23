import { bezierY } from "$lib/theme/bezier";
import type { Bezier } from "$lib/theme/names";

// Scroll sync between the editor and the preview. The panes line up on matching points (a tag's line
// in the editor, its element in the preview) and move in proportion between them, so wrapped lines
// and tall blocks on one side don't pull the other out of step.

export type ScrollPoint = { from: number; to: number };

/** The other pane's scrollTop for `top`. `points` pair positions in this pane with the other's, in
 *  text order; `ends` are both panes' largest scrollTop. */
export function mapScroll(top: number, points: ScrollPoint[], ends: ScrollPoint): number {
	if (ends.from <= 0 || ends.to <= 0) return 0;
	let prev: ScrollPoint = { from: 0, to: 0 };
	for (const p of [...points, ends]) {
		// Out of order (a block taller on one side than the next point allows) or past the end: skipped.
		if (p.from <= prev.from || p.to <= prev.to || p.to > ends.to || p.from > ends.from) continue;
		if (top <= p.from) {
			const k = Math.max(0, top - prev.from) / (p.from - prev.from);
			return prev.to + k * (p.to - prev.to);
		}
		prev = p;
	}
	return ends.to;
}

// A big leap (dragging the scrollbar, Ctrl+End, a closed box on one side) glides the other pane there
// instead of teleporting it; ordinary scrolling still follows 1:1, or it would trail behind the wheel.
export const GLIDE_MS = 200;
/** The site's ease-out (--ease-out): starts fast and lands softly, so the leap feels quick. */
const GLIDE_EASE: Bezier = [0.16, 1, 0.3, 1];

/** Whether a jump of `distance` px in a pane `client` px tall is a leap worth gliding. */
export function shouldGlide(distance: number, client: number): boolean {
	return Math.abs(distance) > client / 2;
}

/** Where a glide from `from` to `to` is after `elapsed` ms. */
export function glideAt(from: number, to: number, elapsed: number): number {
	return from + (to - from) * bezierY(GLIDE_EASE, Math.min(1, elapsed / GLIDE_MS));
}

// Ordinary scrolling eases the other pane toward its place instead of copying every step.
export const DAMP_MS = 80;

/** One frame of the damped follow: `elapsed` ms closer from `pos` to `target`. */
export function dampTo(pos: number, target: number, elapsed: number): number {
	const next = target + (pos - target) * Math.exp(-elapsed / DAMP_MS);
	return Math.abs(target - next) < 0.5 ? target : next;
}
