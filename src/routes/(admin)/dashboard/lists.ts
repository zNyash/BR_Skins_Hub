import type { Doc, Id } from "$convex/_generated/dataModel";
import { PLAYER_HAS, PLAYER_LIST, SKIN_HAS, SKIN_LIST } from "$lib/hooks/list-query.svelte";
import { presentCards } from "$lib/setup/setup";
import type { Field, ListConfig } from "$lib/search/types";
import type { SkinWithPlayers } from "$lib/types";

export type PlayerListCtx = { skinCounts: Map<Id<"players">, number>; now: number };

const STALE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;
/** How many skins each player uses. Players on no skin are absent (use `?? 0`). */
export function skinCountByPlayer(skins: SkinWithPlayers[]): Map<Id<"players">, number> {
	const counts = new Map<Id<"players">, number>();
	for (const skin of skins) {
		for (const p of skin.players) counts.set(p._id, (counts.get(p._id) ?? 0) + 1);
	}
	return counts;
}

export function setupFilled(player: Doc<"players">): number {
	return presentCards(player.setup).size;
}

export function isStale(player: Doc<"players">, now: number): boolean {
	return player.synced_at === undefined || now - player.synced_at > STALE_AFTER_MS;
}

export const DASHBOARD_PLAYER_LIST: ListConfig<Doc<"players">, PlayerListCtx> = {
	...PLAYER_LIST,
	fields: [
		// Safe: no public field reads the context. Its has: is replaced below.
		...(PLAYER_LIST.fields.filter((f) => f.key !== "has") as readonly Field<
			Doc<"players">,
			PlayerListCtx
		>[]),
		{
			...PLAYER_HAS,
			things: [
				...PLAYER_HAS.things,
				{
					value: "skins",
					label: "dashboard.filter.has.skins",
					test: (p, ctx) => (ctx.skinCounts.get(p._id) ?? 0) > 0
				}
			],
			description: "dashboard.filter.player_has",
			example: "!has:skins"
		},
		{
			key: "synced",
			kind: "date",
			// Never synced reads as the distant past, so it is "before" any date.
			get: (p) => p.synced_at ?? -Infinity,
			description: "dashboard.filter.synced",
			example: "synced:before(30d)"
		}
	],
	defaultSort: "updated",
	// The layouts add an href that keeps `?q=`; the public page link doesn't belong here.
	href: undefined
};

export const DASHBOARD_SKIN_LIST: ListConfig<SkinWithPlayers> = {
	...SKIN_LIST,
	keys: ["name", "author", "tags", "players.name", "players.previous_usernames"],
	fields: [
		...SKIN_LIST.fields,
		{
			key: "player",
			kind: "text",
			get: (s) => s.players.flatMap((p) => [p.name, ...(p.previous_usernames ?? [])]),
			description: "dashboard.filter.used_by",
			example: "player:logemi"
		},
		{
			...SKIN_HAS,
			things: [
				...SKIN_HAS.things,
				{
					value: "images",
					label: "dashboard.filter.has.images",
					test: (s: SkinWithPlayers) => s.preview_images.length > 0
				}
			]
		}
	],
	defaultSort: "updated",
	// The layouts add an href that keeps `?q=`; the public page link doesn't belong here.
	href: undefined
};
