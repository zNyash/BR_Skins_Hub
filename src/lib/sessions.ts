import type { TKey } from "$lib/i18n/dict";
import { formatDate, type Locale } from "$lib/i18n/core";
import type { SessionItem } from "$lib/types";

// How the Sessions list words one login.

type Translate = (key: TKey, params?: Record<string, string | number>) => string;

const DAY_MS = 24 * 60 * 60 * 1000;
const HANDHELD_SYSTEMS = ["Android", "iPhone", "iPad"];

export function sessionName(s: Pick<SessionItem, "browser" | "os">, t: Translate): string {
	if (s.browser && s.os) {
		return t("profile.settings.sessions.name", { browser: s.browser, os: s.os });
	}
	return s.browser ?? s.os ?? t("profile.settings.sessions.unknown_browser");
}

export function sessionPlace(s: Pick<SessionItem, "city" | "country">, t: Translate): string {
	const place = [s.city, s.country].filter(Boolean).join(", ");
	return place || t("profile.settings.sessions.unknown_place");
}

/** The visitor's calendar day as a number, so two times can be compared by day. */
function localDay(ms: number): number {
	const date = new Date(ms);
	return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY_MS;
}

export function shortDate(ms: number, lang: Locale): string {
	return formatDate(ms, lang, { month: "short", day: "numeric" });
}

export function lastUsedLabel(at: number, now: number, lang: Locale, t: Translate): string {
	const daysAgo = localDay(now) - localDay(at);
	if (daysAgo <= 0) return t("profile.settings.sessions.used_today");
	if (daysAgo === 1) return t("profile.settings.sessions.used_yesterday");
	return t("profile.settings.sessions.used_on", { date: shortDate(at, lang) });
}

export function isHandheld(os: string | null): boolean {
	return os !== null && HANDHELD_SYSTEMS.includes(os);
}
