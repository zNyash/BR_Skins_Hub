import { api } from "$convex/_generated/api";
import { cachedQuery } from "$lib/server/cache";
import { convex } from "$lib/server/convex";

// Views and downloads live in their own Convex tables (see convex/schema.ts, "Counters"), so a
// hit doesn't invalidate the cached list queries. These put them back on the documents. Until
// migrations:moveCounters has run, the old field on the document still holds part of the count.

type Counts = Map<string, number>;

const toMap = (rows: { id: string; count: number }[]): Counts =>
	new Map(rows.map((r) => [r.id, r.count]));

// `fresh` skips the hour-long cache; the dashboard always wants the live numbers.
export const viewCounts = async (fresh = false) =>
	toMap(await (fresh ? convex.query : cachedQuery)(api.players.viewCounts, {}));
export const downloadCounts = async (fresh = false) =>
	toMap(await (fresh ? convex.query : cachedQuery)(api.skins.downloadCounts, {}));

export function withViews<T extends { _id: string; views?: number }>(
	player: T,
	counts: Counts | number
): T & { views: number } {
	const count = typeof counts === "number" ? counts : (counts.get(player._id) ?? 0);
	return { ...player, views: (player.views ?? 0) + count };
}

export function withDownloads<T extends { _id: string; download_count?: number }>(
	skin: T,
	counts: Counts | number
): T & { download_count: number } {
	const count = typeof counts === "number" ? counts : (counts.get(skin._id) ?? 0);
	return { ...skin, download_count: (skin.download_count ?? 0) + count };
}
