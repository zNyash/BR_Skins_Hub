import type { Infer } from "convex/values";
import type { playerSetup } from "../validators";

export type Setup = Infer<typeof playerSetup>;
export type SetupPatch = { [K in keyof Setup]?: Setup[K] | null };

function pruneCard(card: object): object | null {
	const entries = Object.entries(card).filter(
		([, value]) => value !== undefined && !(Array.isArray(value) && value.length === 0)
	);
	return entries.length > 0 ? Object.fromEntries(entries) : null;
}

export function applySetupPatch(current: Setup | undefined, patch: SetupPatch): Setup | undefined {
	const next: Record<string, unknown> = { ...current };
	for (const [key, value] of Object.entries(patch)) {
		if (value === undefined) continue;
		const kept = value === null ? null : typeof value === "object" ? pruneCard(value) : value;
		if (kept === null) delete next[key];
		else next[key] = kept;
	}
	return Object.keys(next).length > 0 ? (next as Setup) : undefined;
}
