import { toast } from "svelte-sonner";
import type { Doc } from "$convex/_generated/dataModel";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import { stalestFirst, syncPlayers, type SyncResult } from "./sync-players";

const MAX_NAMES_SHOWN = 10;

/**
 * The "Sync all" run in this tab. It takes minutes, so it lives outside the Players page: it keeps
 * going while you use the rest of the dashboard, and its progress is there when you come back.
 */
export const syncRun = $state({ running: false, done: 0, total: 0 });

export async function syncAllPlayers(players: Doc<"players">[], reload: () => Promise<unknown>) {
	if (syncRun.running) return;
	Object.assign(syncRun, { running: true, done: 0, total: players.length });
	try {
		const result = await syncPlayers(stalestFirst(players), {
			sync: (p) => request("/api/players/sync", { method: "POST", body: { osu_id: p.osu_id } }),
			onProgress: (done) => (syncRun.done = done)
		});
		showResult(result);
		await reload();
	} catch (e) {
		toast.error((e as Error).message);
	} finally {
		syncRun.running = false;
	}
}

function showResult(result: SyncResult) {
	const synced = t("dashboard.players.sync_all.done", { count: result.synced });
	if (result.stopped !== null) {
		toast.error(t("dashboard.players.sync_all.stopped", { reason: result.stopped }), {
			description: synced
		});
		return;
	}
	const problems = problemsOf(result);
	if (!problems) {
		toast.success(synced);
		return;
	}
	// Stays until closed: nobody watches a run this long, and the names are what to go fix.
	toast.warning(synced, { description: problems, duration: Infinity, closeButton: true });
}

function problemsOf({ missing, failed }: SyncResult): string {
	const lines: string[] = [];
	if (missing.length > 0) {
		const shown = missing.slice(0, MAX_NAMES_SHOWN).join(", ");
		const names = missing.length > MAX_NAMES_SHOWN ? `${shown}…` : shown;
		lines.push(t("dashboard.players.sync_all.missing", { total: missing.length, names }));
	}
	if (failed > 0) lines.push(t("dashboard.players.sync_all.failed", { count: failed }));
	return lines.join(" · ");
}
