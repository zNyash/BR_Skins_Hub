import type { REPORT_REASONS } from "$convex/validators";
import type { ReportTargetType } from "$convex/lib/reports";
import type { TKey } from "$lib/i18n/dict";

export type ReportReason = (typeof REPORT_REASONS)[number];
export type ReportTarget = { type: ReportTargetType; id: string; name: string };

/** Dictionary keys of the reasons' names. */
export const REPORT_LABELS = {
	wrong_info: "errors.report_reason.wrong_info",
	inappropriate: "errors.report_reason.inappropriate",
	broken_download: "errors.report_reason.broken_download",
	duplicate: "errors.report_reason.duplicate",
	other: "errors.report_reason.other"
} as const satisfies Record<ReportReason, TKey>;
