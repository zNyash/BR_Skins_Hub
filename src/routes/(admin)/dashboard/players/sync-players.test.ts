import { describe, expect, it, vi } from "vitest";
import { RequestError } from "$lib/api";
import { SYNC_INTERVAL_MS, stalestFirst, syncPlayers } from "./sync-players";

vi.mock("$lib/i18n/t.svelte", () => ({ t: (key: string) => key }));

const player = (name: string, synced_at?: number) => ({ name, osu_id: name.length, synced_at });
const named = (...names: string[]) => names.map((n) => player(n));

/** A clock that only moves when the sync waits or a request takes time. */
function fakeClock() {
	let now = 0;
	return {
		now: () => now,
		wait: async (ms: number) => void (now += ms),
		pass: (ms: number) => void (now += ms)
	};
}

describe("SYNC_INTERVAL_MS", () => {
	it("stays under osu!'s 60 requests a minute", () => {
		expect(60_000 / SYNC_INTERVAL_MS).toBeLessThan(60);
	});
});

describe("stalestFirst", () => {
	it("starts with players never synced, then the oldest syncs", () => {
		const order = stalestFirst([player("new", 9), player("never"), player("old", 1)]);
		expect(order.map((p) => p.name)).toEqual(["never", "old", "new"]);
	});
});

describe("syncPlayers", () => {
	it("starts one player per interval, counting the time a request took", async () => {
		const clock = fakeClock();
		const starts: number[] = [];
		await syncPlayers(named("a", "b", "c"), {
			clock,
			sync: async () => {
				starts.push(clock.now());
				clock.pass(500);
			}
		});
		expect(starts).toEqual([0, SYNC_INTERVAL_MS, 2 * SYNC_INTERVAL_MS]);
	});

	it("doesn't wait after the last player", async () => {
		const clock = fakeClock();
		await syncPlayers(named("a"), { clock, sync: async () => {} });
		expect(clock.now()).toBe(0);
	});

	it("reports how many players are done", async () => {
		const done: number[] = [];
		await syncPlayers(named("a", "b"), {
			clock: fakeClock(),
			sync: async () => {},
			onProgress: (n) => done.push(n)
		});
		expect(done).toEqual([1, 2]);
	});

	it("keeps going past players osu! doesn't have, however many", async () => {
		const result = await syncPlayers(named("a", "b", "c", "d", "ok"), {
			clock: fakeClock(),
			sync: async (p) => {
				if (p.name !== "ok") throw new RequestError("No such user", 404);
			}
		});
		expect(result).toEqual({ synced: 1, missing: ["a", "b", "c", "d"], failed: 0, stopped: null });
	});

	it("gets past a single failed request", async () => {
		const result = await syncPlayers(named("a", "blip", "c"), {
			clock: fakeClock(),
			sync: async (p) => {
				if (p.name === "blip") throw new RequestError("Can't reach osu!", 502);
			}
		});
		expect(result).toEqual({ synced: 2, missing: [], failed: 1, stopped: null });
	});

	it("stops after three failures in a row instead of hammering osu!", async () => {
		const sync = vi.fn(async () => {
			throw new RequestError("Can't reach osu!", 502);
		});
		const result = await syncPlayers(named("a", "b", "c", "d", "e"), {
			clock: fakeClock(),
			sync
		});
		expect(sync).toHaveBeenCalledTimes(3);
		expect(result.stopped).toBe("Can't reach osu!");
	});
});
