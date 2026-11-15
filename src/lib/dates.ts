/** A day like "Jul (7) 18, 2026": the month's name and number, so nobody has to count months. */
export function formatDay(timestamp: number): string {
	const date = new Date(timestamp);
	const month = date.toLocaleString("en-US", { month: "short" });
	return `${month} (${date.getMonth() + 1}) ${date.getDate()}, ${date.getFullYear()}`;
}

const relative = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 365 * 24 * 3600],
	["month", 30 * 24 * 3600],
	["week", 7 * 24 * 3600],
	["day", 24 * 3600],
	["hour", 3600],
	["minute", 60]
];

/**
 * How long ago (or until) `timestamp` is, in the largest whole unit: "4 months ago", "yesterday",
 * "in 2 days". Under a minute is "just now". Rounds down, so 11 months stays "11 months ago".
 */
export function timeAgo(timestamp: number, now = Date.now()): string {
	const seconds = (timestamp - now) / 1000;
	for (const [unit, size] of UNITS) {
		const amount = Math.trunc(seconds / size);
		if (amount !== 0) return relative.format(amount, unit);
	}
	return "just now";
}
