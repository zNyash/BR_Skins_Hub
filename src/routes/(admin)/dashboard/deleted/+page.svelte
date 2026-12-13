<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate, invalidateAll } from "$app/navigation";
	import { request } from "$lib/api";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Card } from "@brskins/ui/card";
	import { Button } from "@brskins/ui/primitives/button";
	import EmptyState from "../components/empty-state.svelte";
	import { timeAgo } from "../derive";

	let { data } = $props();

	type Table = "players" | "skins" | "devices";
	const GROUPS: { table: Table; title: string; icon: string }[] = [
		{ table: "players", title: "Players", icon: "users" },
		{ table: "skins", title: "Skins", icon: "palette" },
		{ table: "devices", title: "Devices", icon: "cpu" }
	];

	const total = $derived(GROUPS.reduce((n, g) => n + data.deleted[g.table].length, 0));
	// Who deleted it, by name when they have a player page.
	const nameOf = (osuId: number | null) =>
		osuId === null
			? "someone"
			: (data.players.find((p) => p.osu_id === osuId)?.name ?? `osu! ${osuId}`);

	let busy = $state<string | null>(null);

	async function restore(table: Table, id: string, name: string) {
		busy = id;
		try {
			await request("/api/deleted/restore", { method: "POST", body: { table, id } });
			// Restored items come back in every list, so everything reloads.
			await invalidateAll();
			toast.success(`${name} is back`);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = null;
		}
	}

	async function purge(table: Table, id: string, name: string) {
		const ok = await askConfirm({
			title: `Delete ${name} for good?`,
			description:
				"It's gone from the database, and its files go to the trash. This can't be undone.",
			confirmLabel: "Delete for good",
			cancelLabel: "Keep it",
			destructive: true
		});
		if (!ok) return;
		busy = id;
		try {
			await request(`/api/deleted/${table}/${id}`, { method: "DELETE" });
			await invalidate("app:deleted");
			toast.success(`${name} was deleted for good`);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = null;
		}
	}
</script>

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<h1 class="text-page-title">Deleted</h1>
		<p class="text-body text-text-muted">
			Only you see these. Anyone who deleted them sees them as gone. Restore brings back everything
			as it was.
		</p>

		{#if total === 0}
			<EmptyState icon="trash-2" title="Nothing deleted" />
		{/if}
		{#each GROUPS as group (group.table)}
			{@const items = data.deleted[group.table]}
			{#if items.length > 0}
				<Card title={group.title} icon={group.icon} level={2}>
					<ul class="flex flex-col gap-2">
						{#each items as item (item._id)}
							<li class="flex flex-wrap items-center gap-3 rounded-md bg-layer-2 p-3">
								<div class="flex min-w-0 flex-1 flex-col">
									<span class="truncate text-body-strong">{item.name}</span>
									<span class="text-caption text-text-muted">
										Deleted by {nameOf(item.deleted_by)} · {timeAgo(item.deleted_at, Date.now())}
									</span>
								</div>
								<Button
									size="sm"
									disabled={busy === item._id}
									onclick={() => restore(group.table, item._id, item.name)}
								>
									Restore
								</Button>
								<Button
									size="sm"
									variant="ghost"
									class="text-error hover:bg-layer-3"
									disabled={busy === item._id}
									onclick={() => purge(group.table, item._id, item.name)}
								>
									Delete for good
								</Button>
							</li>
						{/each}
					</ul>
				</Card>
			{/if}
		{/each}
	</div>
</div>
