/** An image index moved past either end wraps around: next from the last is the first. */
export function wrapIndex(index: number, total: number): number {
	return total === 0 ? 0 : ((index % total) + total) % total;
}
