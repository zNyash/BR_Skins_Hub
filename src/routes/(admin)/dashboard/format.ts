import type { Doc } from "$convex/_generated/dataModel";
import type { DashboardPlayer, DashboardSkin } from "$lib/types";
import { intlLocale, type Locale } from "$lib/i18n/core";
import { english, type Translate } from "$lib/i18n/english";
import { timeAgo as relativeTime } from "@brskins/ui/dates";

type Recent = { kind: "player"; doc: DashboardPlayer } | { kind: "skin"; doc: DashboardSkin };

export function recentlyEdited(
	players: DashboardPlayer[],
	skins: DashboardSkin[],
	n: number
): Recent[] {
	const all: Recent[] = [
		...players.map((doc) => ({ kind: "player" as const, doc })),
		...skins.map((doc) => ({ kind: "skin" as const, doc }))
	];
	const time = (r: Recent) => r.doc.updated_at ?? -Infinity;
	// Compare instead of subtracting: -Infinity - -Infinity is NaN.
	return all.sort((a, b) => (time(a) < time(b) ? 1 : time(a) > time(b) ? -1 : 0)).slice(0, n);
}

/** "5 minutes ago" in the visitor's language; `justNow` under a minute. */
export function timeAgo(
	time: number,
	now: number,
	locale: Locale = "en",
	justNow = "just now"
): string {
	return relativeTime(time, now, intlLocale(locale), justNow);
}

export function formatArea(d: { full_w?: number; full_h?: number }): string | null {
	return d.full_w && d.full_h ? `${d.full_w} × ${d.full_h} mm` : null;
}

export function syncSummary(
	run: Doc<"deviceSync"> | null,
	now: number,
	t: Translate = english,
	locale: Locale = "en"
): { text: string; error: boolean } {
	if (!run) return { text: t("dashboard.devices.sync.never"), error: false };
	if (!run.ok) {
		const error = run.error ?? t("dashboard.devices.sync.unknown_error");
		return { text: t("dashboard.devices.sync.failed", { error }), error: true };
	}
	const params = {
		ago: timeAgo(run.ran_at, now, locale, t("common.just_now")),
		added: run.added,
		updated: run.updated,
		skipped: run.skipped.length
	};
	return {
		text: t(
			run.skipped.length > 0
				? "dashboard.devices.sync.done_skipped"
				: "dashboard.devices.sync.done",
			params
		),
		error: false
	};
}
