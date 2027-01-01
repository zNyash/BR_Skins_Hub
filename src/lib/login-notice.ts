import type { LoginResult } from "$convex/auth";
import { SELF_DELETE_NOTICE_DAYS } from "$convex/lib/autoProfile";
import { DAY_MS } from "$convex/lib/time";

// What the player is told after a login that didn't go as usual, or a session that ended. It rides
// a short-lived cookie to the next page load, where the root layout shows it as a toast.

const KINDS = [
	"checks",
	"paused",
	"capped",
	"self_deleted",
	"logins_paused",
	"rate_limited",
	"session_ended"
] as const;
export type LoginNotice = { kind: (typeof KINDS)[number]; until?: number };

export function noticeFor(result: LoginResult): LoginNotice | null {
	switch (result.outcome) {
		case "no_page_checks":
			return { kind: "checks" };
		case "no_page_paused":
			return { kind: "paused" };
		case "no_page_capped":
			return { kind: "capped" };
		case "blocked_paused":
			return { kind: "logins_paused" };
		case "self_deleted":
			return {
				kind: "self_deleted",
				until: (result.deleted_at ?? 0) + SELF_DELETE_NOTICE_DAYS * DAY_MS
			};
		default:
			return null;
	}
}

export function encodeNotice(notice: LoginNotice): string {
	return JSON.stringify(notice);
}

/** The cookie is the browser's to edit, so anything that isn't a notice reads as none. */
export function decodeNotice(raw: string | undefined): LoginNotice | null {
	if (!raw) return null;
	try {
		const value = JSON.parse(raw);
		if (!KINDS.includes(value?.kind)) return null;
		return typeof value.until === "number"
			? { kind: value.kind, until: value.until }
			: { kind: value.kind };
	} catch {
		return null;
	}
}
