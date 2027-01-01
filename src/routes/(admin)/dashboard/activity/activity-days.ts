import { intlLocale, type Locale } from "$lib/i18n/core";

/** Brasília, where the community is. Fixed, so the server and every browser cut the days alike. */
const TIME_ZONE = "America/Sao_Paulo";
const DAY_MS = 24 * 60 * 60 * 1000;

/** The calendar day as midnight UTC, so two days can be subtracted. */
function dayOf(time: number): number {
	// "sv-SE" writes dates as 2026-12-31.
	return Date.parse(new Intl.DateTimeFormat("sv-SE", { timeZone: TIME_ZONE }).format(time));
}

/** "Today", "Yesterday", "December 28", or with the year when it's another one. */
function dayLabel(day: number, today: number, locale: Locale): string {
	const daysAgo = (today - day) / DAY_MS;
	const language = intlLocale(locale);
	if (daysAgo <= 1) {
		const word = new Intl.RelativeTimeFormat(language, { numeric: "auto" }).format(-daysAgo, "day");
		return word.charAt(0).toUpperCase() + word.slice(1);
	}
	const sameYear = new Date(day).getUTCFullYear() === new Date(today).getUTCFullYear();
	return new Intl.DateTimeFormat(language, {
		timeZone: "UTC",
		day: "numeric",
		month: "long",
		...(!sameYear && { year: "numeric" })
	}).format(day);
}

export type Day<T> = { day: number; label: string; lines: T[] };

/** Lines (newest first) under the day they happened. */
export function groupByDay<T extends { _creationTime: number }>(
	lines: T[],
	now: number,
	locale: Locale
): Day<T>[] {
	const today = dayOf(now);
	const days: Day<T>[] = [];
	for (const line of lines) {
		const day = dayOf(line._creationTime);
		if (days.at(-1)?.day !== day) {
			days.push({ day, label: dayLabel(day, today, locale), lines: [] });
		}
		days.at(-1)!.lines.push(line);
	}
	return days;
}

export function clockTime(time: number, locale: Locale): string {
	return new Intl.DateTimeFormat(intlLocale(locale), {
		timeZone: TIME_ZONE,
		timeStyle: "short"
	}).format(time);
}

/** The whole date and time, for the hover. */
export function fullDate(time: number, locale: Locale): string {
	return new Intl.DateTimeFormat(intlLocale(locale), {
		timeZone: TIME_ZONE,
		dateStyle: "full",
		timeStyle: "short"
	}).format(time);
}
