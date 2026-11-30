import type { Id } from "$convex/_generated/dataModel";

export type DraftSkin = { id: Id<"skins">; hidden: boolean };

export function skinsChanged(a: readonly DraftSkin[], b: readonly DraftSkin[]): boolean {
	return a.length !== b.length || a.some((s, i) => s.id !== b[i].id || s.hidden !== b[i].hidden);
}
