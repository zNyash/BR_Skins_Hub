import { REPORT_REASONS, type REPORT_TARGETS } from "../validators";

export type ReportTargetType = (typeof REPORT_TARGETS)[number];
export type ReportReason = (typeof REPORT_REASONS)[number];

/** Open reports one person may have at once. */
export const MAX_OPEN_REPORTS = 5;

/** The reasons a target can be reported for: a broken download only makes sense for a skin. */
export function reasonsFor(type: ReportTargetType): readonly ReportReason[] {
	return type === "skin" ? REPORT_REASONS : REPORT_REASONS.filter((r) => r !== "broken_download");
}
