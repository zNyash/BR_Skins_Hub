type Pane = { height: number; client: number };

/** The other pane's scrollTop for the same fraction of the way down. */
export function mapScroll(from: Pane & { top: number }, to: Pane): number {
	const fromRange = from.height - from.client;
	const toRange = to.height - to.client;
	if (fromRange <= 0 || toRange <= 0) return 0;
	return Math.min(1, Math.max(0, from.top / fromRange)) * toRange;
}
