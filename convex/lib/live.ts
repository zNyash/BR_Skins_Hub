// Soft delete: deleting a player, skin or device only stamps `deleted_at`. Everything a visitor,
// player, Moderator or Admin reads goes through these, so a deleted item reads as gone. Only the
// Owner's Deleted page (convex/deleted.ts) sees them.

type Deletable = { deleted_at?: number };

export function isLive<T extends Deletable>(doc: T | null | undefined): doc is T {
	return doc != null && doc.deleted_at === undefined;
}

export function live<T extends Deletable>(docs: T[]): T[] {
	return docs.filter(isLive);
}
