import type { Bezier, Series } from "./model";

// One axis of a cubic bezier whose end points are fixed at 0 and 1.
function axis(a: number, b: number, t: number) {
	const u = 1 - t;
	return 3 * u * u * t * a + 3 * u * t * t * b + t * t * t;
}

// x(t) is monotonic for x1, x2 in [0, 1], so bisection finds the t that matches x.
export function bezierY([x1, y1, x2, y2]: Bezier, x: number) {
	if (x <= 0) return 0;
	if (x >= 1) return 1;
	let lo = 0;
	let hi = 1;
	for (let i = 0; i < 50; i++) {
		const mid = (lo + hi) / 2;
		if (axis(x1, x2, mid) < x) lo = mid;
		else hi = mid;
	}
	return axis(y1, y2, (lo + hi) / 2);
}

export function sampleSeries<N extends string>(
	series: Series,
	names: readonly N[],
	[min, max]: [min: number, max: number]
) {
	const { from, to, curve, round, pins } = series;
	const last = Math.max(names.length - 1, 1);
	const clamp = (v: number) => Math.min(max, Math.max(min, v));
	const out = {} as Record<N, number>;
	names.forEach((name, i) => {
		const pin = pins[name];
		if (pin !== undefined) {
			out[name] = clamp(pin);
			return;
		}
		const clamped = clamp(from + (to - from) * bezierY(curve, i / last));
		// toFixed drops the float noise that rounding to a step like 0.1 leaves behind
		out[name] = Number((Math.round(clamped / round) * round).toFixed(4));
	});
	return out;
}
