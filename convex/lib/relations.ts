import { fail } from "./functions";
import { isLive } from "./live";
import { sortPlayerSkins } from "./order";
import type { Id } from "../_generated/dataModel";
import type { DatabaseReader, DatabaseWriter } from "../_generated/server";

export type SkinEntry = { id: Id<"skins">; hidden: boolean };

function playerRelations(db: DatabaseReader, playerId: Id<"players">) {
	return db
		.query("playerSkins")
		.withIndex("by_player", (q) => q.eq("player_id", playerId))
		.collect();
}

/** The rows whose other side (`side`) is still live. */
async function liveOnly<R extends { skin_id: Id<"skins">; player_id: Id<"players"> }>(
	db: DatabaseReader,
	rows: R[],
	side: "skin_id" | "player_id"
): Promise<R[]> {
	const others = await Promise.all(rows.map((r) => db.get(r[side])));
	return rows.filter((_, i) => isLive(others[i]));
}

export async function setPlayerSkins(
	db: DatabaseWriter,
	playerId: Id<"players">,
	skins: SkinEntry[]
) {
	const current = await playerRelations(db, playerId);

	// Keyed by id, keeping the first occurrence (a Map keeps insertion order, so the order holds too).
	const firstOf = new Map<Id<"skins">, SkinEntry>();
	for (const s of skins) if (!firstOf.has(s.id)) firstOf.set(s.id, s);
	const wanted = [...firstOf.values()];

	const byId = new Map(current.map((r) => [r.skin_id, r]));
	// A deleted skin isn't in the dashboard's list, so it's missing from `skins` without being
	// removed on purpose: its link stays, so restoring the skin brings it back on this profile.
	const toRemove = await liveOnly(
		db,
		current.filter((r) => !firstOf.has(r.skin_id)),
		"skin_id"
	);

	await Promise.all(toRemove.map((r) => db.delete(r._id)));
	await Promise.all(
		wanted.map(({ id, hidden }, position) => {
			const row = byId.get(id);
			if (!row) {
				return db.insert("playerSkins", { player_id: playerId, skin_id: id, position, hidden });
			}
			if (row.position !== position || (row.hidden ?? false) !== hidden) {
				return db.patch(row._id, { position, hidden });
			}
		})
	);
}

/** The live players who use a skin. */
export async function livePlayerIds(
	db: DatabaseReader,
	skinId: Id<"skins">
): Promise<Id<"players">[]> {
	const rows = await db
		.query("playerSkins")
		.withIndex("by_skin", (q) => q.eq("skin_id", skinId))
		.collect();
	return (await liveOnly(db, rows, "player_id")).map((r) => r.player_id);
}

/** A player's live skins in their saved order, as setPlayerSkins takes them. */
export async function liveSkinEntries(
	db: DatabaseReader,
	playerId: Id<"players">
): Promise<SkinEntry[]> {
	const rows = await liveOnly(db, await playerRelations(db, playerId), "skin_id");
	const skins = await Promise.all(rows.map((r) => db.get(r.skin_id)));
	const shown = sortPlayerSkins(
		rows.map((row, i) => ({ row, position: row.position, skin: skins[i]! }))
	);
	return shown.map(({ row }) => ({ id: row.skin_id, hidden: row.hidden ?? false }));
}

/**
 * Mirror of setPlayerSkins: makes exactly `playerIds` use the skin. A player who already has a
 * custom order gets the skin on top of it; without one, date order already shows it first.
 */
export async function setSkinPlayers(
	db: DatabaseWriter,
	skinId: Id<"skins">,
	playerIds: Id<"players">[]
) {
	const current = await db
		.query("playerSkins")
		.withIndex("by_skin", (q) => q.eq("skin_id", skinId))
		.collect();

	const target = new Set(playerIds);
	const currentIds = new Set(current.map((r) => r.player_id));

	// Same for a deleted player: their link stays for a restore.
	const toRemove = await liveOnly(
		db,
		current.filter((r) => !target.has(r.player_id)),
		"player_id"
	);
	const toAdd = [...target].filter((id) => !currentIds.has(id));

	await Promise.all(toRemove.map((r) => db.delete(r._id)));
	await Promise.all(
		toAdd.map(async (playerId) => {
			const positions = (await playerRelations(db, playerId)).flatMap((r) =>
				r.position === undefined ? [] : [r.position]
			);
			const position = positions.length > 0 ? Math.min(...positions) - 1 : undefined;
			await db.insert("playerSkins", { player_id: playerId, skin_id: skinId, position });
		})
	);
}

/**
 * Links the skin at the end of the player's list as the profile shows it. Rows without a position
 * sort after positioned ones by date, so the shown order is written out as 0..n-1 first.
 */
export async function appendPlayerSkin(
	db: DatabaseWriter,
	playerId: Id<"players">,
	skinId: Id<"skins">
) {
	const rows = await playerRelations(db, playerId);
	if (rows.some((r) => r.skin_id === skinId)) return;

	const skins = await Promise.all(rows.map((r) => db.get(r.skin_id)));
	const shown = sortPlayerSkins(
		rows.map((row, i) => ({ row, position: row.position, skin: skins[i] ?? { _creationTime: 0 } }))
	);
	await Promise.all(
		shown.map(({ row }, position) => {
			if (row.position !== position) return db.patch(row._id, { position });
		})
	);
	await db.insert("playerSkins", { player_id: playerId, skin_id: skinId, position: rows.length });
}

export async function reorderSkins(
	db: DatabaseWriter,
	playerId: Id<"players">,
	skinIds: Id<"skins">[]
) {
	// Deleted skins aren't on the page, so they aren't in `skinIds`; their rows stay as they are.
	const current = await liveOnly(db, await playerRelations(db, playerId), "skin_id");
	const currentIds = new Set(current.map((r) => r.skin_id));

	const isSameSet =
		new Set(skinIds).size === skinIds.length &&
		skinIds.length === current.length &&
		skinIds.every((id) => currentIds.has(id));
	if (!isSameSet) fail(409, "errors.skin.list_changed");

	const bySkin = new Map(current.map((r) => [r.skin_id, r]));
	await Promise.all(
		skinIds.map((skinId, position) => {
			const row = bySkin.get(skinId)!;
			if (row.position !== position) return db.patch(row._id, { position });
		})
	);
}

export async function setSkinHidden(
	db: DatabaseWriter,
	playerId: Id<"players">,
	skinId: Id<"skins">,
	hidden: boolean
) {
	const row = await db
		.query("playerSkins")
		.withIndex("by_player_skin", (q) => q.eq("player_id", playerId).eq("skin_id", skinId))
		.unique();
	if (!row) fail(404, "errors.skin.not_used");

	await db.patch(row._id, { hidden });
}

export async function deleteRelations(
	db: DatabaseWriter,
	by: { player: Id<"players"> } | { skin: Id<"skins"> }
) {
	const relations =
		"player" in by
			? await playerRelations(db, by.player)
			: await db
					.query("playerSkins")
					.withIndex("by_skin", (q) => q.eq("skin_id", by.skin))
					.collect();

	await Promise.all(relations.map((r) => db.delete(r._id)));
}
