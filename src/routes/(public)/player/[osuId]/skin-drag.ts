import type { ParsedQuery } from "$lib/search/types";
import type { PlayerSkin } from "$lib/types";

export function canDragSkins(r: ParsedQuery<PlayerSkin, void>): boolean {
	return r.text === "" && r.filters.length === 0 && r.sort.key === "custom" && r.sort.dir === "asc";
}
