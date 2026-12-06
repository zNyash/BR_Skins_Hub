import { v } from "convex/values";

/** The osu! mods a player can tag a skin with, in the order they always show. */
export const MODS = ["NM", "EZ", "HD", "HR", "DT", "HT", "FL"] as const;
export type Mod = (typeof MODS)[number];

export const modValidator = v.union(...MODS.map((m) => v.literal(m)));

/** Each mod once, in the `MODS` order, whatever order they were picked in. */
export function orderMods(mods: readonly Mod[]): Mod[] {
	return MODS.filter((m) => mods.includes(m));
}

type SkinFlags = { main?: boolean; hidden?: boolean; mods?: Mod[] };

/** The playerSkins fields to write: only the keys the request sent, mods in order. */
export function skinPatch(input: {
	main?: boolean;
	hidden?: boolean;
	mods?: readonly Mod[];
}): SkinFlags {
	const patch: SkinFlags = {};
	if (input.main !== undefined) patch.main = input.main;
	if (input.hidden !== undefined) patch.hidden = input.hidden;
	if (input.mods !== undefined) patch.mods = orderMods(input.mods);
	return patch;
}

/** The players behind a skin's relations, without `selfId` and without deleted players. */
export function otherPlayers<P extends { _id: string }>(
	relations: readonly { player_id: string }[],
	playersById: Map<string, P>,
	selfId: string
): P[] {
	return relations.flatMap((r) => {
		const player = r.player_id === selfId ? undefined : playersById.get(r.player_id);
		return player ? [player] : [];
	});
}
