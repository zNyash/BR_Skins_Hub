export function formatDay(timestamp: number, locale = "en-US"): string {
	const date = new Date(timestamp);
	const month = date.toLocaleString(locale, { month: "short" });
	return `${month} (${date.getMonth() + 1}) ${date.getDate()}, ${date.getFullYear()}`;
}

const formatters = new Map<string, Intl.RelativeTimeFormat>();

function relativeFormat(locale: string) {
	let format = formatters.get(locale);
	if (!format) {
		format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
		formatters.set(locale, format);
	}
	return format;
}

const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
	["year", 365 * 24 * 3600],
	["month", 30 * 24 * 3600],
	["week", 7 * 24 * 3600],
	["day", 24 * 3600],
	["hour", 3600],
	["minute", 60]
];

export function timeAgo(
	timestamp: number,
	now = Date.now(),
	locale = "en-US",
	justNow = "just now"
): string {
	const seconds = (timestamp - now) / 1000;
	for (const [unit, size] of UNITS) {
		const amount = Math.trunc(seconds / size);
		if (amount !== 0) return relativeFormat(locale).format(amount, unit);
	}
	return justNow;
}
