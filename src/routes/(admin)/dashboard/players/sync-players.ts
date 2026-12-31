import { RequestError } from "$lib/api";

/** osu! asks for at most 60 requests a minute. This makes 50, leaving room for people signing in. */
export const SYNC_INTERVAL_MS = 1200;

const MAX_FAILURES_IN_A_ROW = 3;

type SyncTarget = { name: string; osu_id: number; synced_at?: number };

type Clock = { now: () => number; wait: (ms: number) => Promise<void> };

const realClock: Clock = {
	now: () => performance.now(),
	wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms))
};

export type SyncResult = {
	synced: number;
	/** Names of the players osu! doesn't have anymore. */
	missing: string[];
	/** Players whose request failed for any other reason. */
	failed: number;
	/** Why the run gave up early, or null when it reached the end. */
	stopped: string | null;
};

/** Oldest sync first, so a run cut short leaves the freshest players for the next one. */
export function stalestFirst<T extends SyncTarget>(players: T[]): T[] {
	return players.toSorted((a, b) => (a.synced_at ?? 0) - (b.synced_at ?? 0));
}

/** Syncs the players one by one, starting at most one per SYNC_INTERVAL_MS. */
export async function syncPlayers<T extends SyncTarget>(
	players: T[],
	options: {
		sync: (player: T) => Promise<unknown>;
		onProgress?: (done: number) => void;
		clock?: Clock;
	}
): Promise<SyncResult> {
	const { sync, onProgress, clock = realClock } = options;
	const result: SyncResult = { synced: 0, missing: [], failed: 0, stopped: null };
	let failuresInARow = 0;

	for (const [i, player] of players.entries()) {
		const startedAt = clock.now();
		try {
			await sync(player);
			result.synced++;
			failuresInARow = 0;
		} catch (e) {
			if (e instanceof RequestError && e.status === 404) {
				result.missing.push(player.name);
				failuresInARow = 0;
			} else {
				result.failed++;
				failuresInARow++;
				if (failuresInARow === MAX_FAILURES_IN_A_ROW) {
					result.stopped = (e as Error).message;
					return result;
				}
			}
		}
		onProgress?.(i + 1);

		const isLast = i === players.length - 1;
		if (!isLast) await clock.wait(Math.max(0, SYNC_INTERVAL_MS - (clock.now() - startedAt)));
	}
	return result;
}
