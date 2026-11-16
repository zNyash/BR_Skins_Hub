import type { ParsedQuery } from "$lib/search/types";
import type { PlayerSkin } from "$lib/types";

/** Dragging only makes sense on the player's own order, unfiltered: Custom, first to last. */
export function canDragSkins(r: ParsedQuery<PlayerSkin, void>): boolean {
	return r.text === "" && r.filters.length === 0 && r.sort.key === "custom" && r.sort.dir === "asc";
}
