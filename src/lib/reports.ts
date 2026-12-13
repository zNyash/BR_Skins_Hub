import type { REPORT_REASONS } from "$convex/validators";

export type ReportReason = (typeof REPORT_REASONS)[number];
export type ReportTarget = { type: "player" | "skin"; id: string; name: string };

export const REPORT_LABELS: Record<ReportReason, string> = {
	wrong_info: "Wrong information",
	inappropriate: "Inappropriate",
	broken_download: "Broken download",
	duplicate: "Duplicate",
	other: "Something else"
};
