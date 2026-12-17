import type { FunctionReturnType } from "convex/server";
import type { api } from "$convex/_generated/api";
import { normalizeSkinName } from "$convex/lib/skinRequests";
import type { Translate } from "$lib/i18n/english";

export type FieldChoice =
	| { kind: "same"; value: string }
	| { kind: "choose"; player: string; file: string; picked: "file" };

/**
 * What the review screen offers for a field the player typed and the .osk may also have: one
 * plain value when they agree (after trimming) or only one exists, otherwise both, the file's
 * picked first.
 */
export function fieldChoice(
	player: string | undefined,
	file: string | null | undefined
): FieldChoice {
	const p = player?.trim() ?? "";
	const f = file?.trim() ?? "";
	if (!p || !f || p === f) return { kind: "same", value: f || p };
	return { kind: "choose", player: p, file: f, picked: "file" };
}

/** The first live skin named like any of `names`, case and spacing ignored. */
export function duplicateOf<S extends { _id: string; name: string }>(
	names: (string | null | undefined)[],
	skins: S[]
): S | null {
	const wanted = new Set(names.flatMap((n) => (n?.trim() ? [normalizeSkinName(n)] : [])));
	if (wanted.size === 0) return null;
	return skins.find((s) => wanted.has(normalizeSkinName(s.name))) ?? null;
}

/** The decline reason the dialog starts with: points the player at the skin already on the site. */
export function declineReasonFor(match: { name: string } | null, t: Translate): string {
	return match ? t("dashboard.requests.duplicate_reason", { name: match.name }) : "";
}

/** One pending request as `skinRequests.pending` returns it. */
export type PendingRequest = FunctionReturnType<typeof api.skinRequests.pending>[number];
