import { v, type Infer } from "convex/values";

// Who gets a player page made for them on login (spec 2026-12-17-br-auto-profiles-design.md).

export const HOUR_MS = 60 * 60 * 1000;
export const DAY_MS = 24 * HOUR_MS;

export const MIN_ACCOUNT_AGE_MS = 365 * DAY_MS;
export const MIN_PLAY_TIME_S = 20 * 3600;
export const MIN_ACTIVE_MONTHS = 6;
export const AUTO_PROFILES_PER_HOUR = 25;
/** What the player is told; the page is really purged after SELF_DELETE_PURGE_DAYS. */
export const SELF_DELETE_NOTICE_DAYS = 30;
export const SELF_DELETE_PURGE_DAYS = 60;

/** The parts of the osu! login profile the checks read. osu! leaves the stats out for some
 * accounts, so they may be null, which counts as failing. */
export const osuAccountValidator = v.object({
	country_code: v.string(),
	is_bot: v.boolean(),
	is_restricted: v.boolean(),
	join_date: v.string(),
	play_time: v.union(v.number(), v.null()),
	monthly_playcounts: v.union(
		v.array(v.object({ start_date: v.string(), count: v.number() })),
		v.null()
	)
});
export type OsuAccount = Infer<typeof osuAccountValidator>;

export const accountProblems = [
	"not_br",
	"bot_or_restricted",
	"too_new",
	"too_little_play",
	"too_few_months"
] as const;
export type AccountProblem = (typeof accountProblems)[number];
export const accountProblemValidator = v.union(...accountProblems.map((p) => v.literal(p)));

/** The first check the account fails, or null when it gets a page. */
export function accountProblem(a: OsuAccount, now: number): AccountProblem | null {
	if (a.country_code !== "BR") return "not_br";
	if (a.is_bot || a.is_restricted) return "bot_or_restricted";
	const joined = Date.parse(a.join_date);
	// An unreadable date can't prove the account's age.
	if (Number.isNaN(joined) || now - joined < MIN_ACCOUNT_AGE_MS) return "too_new";
	if ((a.play_time ?? 0) < MIN_PLAY_TIME_S) return "too_little_play";
	const activeMonths = (a.monthly_playcounts ?? []).filter((m) => m.count > 0).length;
	if (activeMonths < MIN_ACTIVE_MONTHS) return "too_few_months";
	return null;
}

/** What a login ended in, kept on each loginEvents row. */
export const loginOutcomes = [
	"existing_player",
	"created",
	"no_page_checks",
	"no_page_capped",
	"no_page_paused",
	"self_deleted",
	"deleted_by_staff",
	"blocked_paused"
] as const;
export type LoginOutcome = (typeof loginOutcomes)[number];
export const loginOutcomeValidator = v.union(...loginOutcomes.map((o) => v.literal(o)));
