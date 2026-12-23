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
