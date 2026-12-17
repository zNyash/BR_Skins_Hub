<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import { toast } from "svelte-sonner";
	import { invalidate, invalidateAll } from "$app/navigation";
	import { request } from "$lib/api";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Card } from "@brskins/ui/card";
	import { Button } from "@brskins/ui/primitives/button";
	import EmptyState from "../components/empty-state.svelte";
	import { timeAgo } from "../format";
	import { DAY_MS, SELF_DELETE_PURGE_DAYS } from "$convex/lib/autoProfile";

	let { data } = $props();

	type Table = "players" | "skins" | "devices";
	const GROUPS: { table: Table; title: TKey; icon: string }[] = [
		{ table: "players", title: "dashboard.section.players", icon: "users" },
		{ table: "skins", title: "dashboard.section.skins", icon: "palette" },
		{ table: "devices", title: "dashboard.section.devices", icon: "cpu" }
	];

	const total = $derived(GROUPS.reduce((n, g) => n + data.deleted[g.table].length, 0));
	// Who deleted it, by name when they have a player page.
	const nameOf = (osuId: number | null) =>
		osuId === null
			? t("dashboard.deleted.someone")
			: (data.players.find((p) => p.osu_id === osuId)?.name ??
				t("dashboard.team.osu_id", { id: String(osuId) }));

	let busy = $state<string | null>(null);

	async function restore(table: Table, id: string, name: string) {
		busy = id;
		try {
			await request("/api/deleted/restore", { method: "POST", body: { table, id } });
			// Restored items come back in every list, so everything reloads.
			await invalidateAll();
			toast.success(t("dashboard.deleted.restored", { name }));
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = null;
		}
	}

	async function purge(table: Table, id: string, name: string) {
		const ok = await askConfirm({
			title: t("dashboard.deleted.purge_title", { name }),
			description: t("dashboard.deleted.purge_text"),
			confirmLabel: t("dashboard.deleted.purge"),
			cancelLabel: t("dashboard.deleted.keep"),
			destructive: true
		});
		if (!ok) return;
		busy = id;
		try {
			await request(`/api/deleted/${table}/${id}`, { method: "DELETE" });
			await invalidate("app:deleted");
			toast.success(t("dashboard.deleted.purged", { name }));
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = null;
		}
	}
</script>

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<h1 class="text-page-title">{t("dashboard.section.deleted")}</h1>
		<p class="text-body text-text-muted">
			{t("dashboard.deleted.intro")}
		</p>

		{#if total === 0}
			<EmptyState icon="trash-2" title={t("dashboard.deleted.empty")} />
		{/if}
		{#each GROUPS as group (group.table)}
			{@const items = data.deleted[group.table]}
			{#if items.length > 0}
				<Card title={t(group.title)} icon={group.icon} level={2}>
					<ul class="flex flex-col gap-2">
						{#each items as item (item._id)}
							<li class="flex flex-wrap items-center gap-3 rounded-md bg-layer-2 p-3">
								<div class="flex min-w-0 flex-1 flex-col">
									<span class="truncate text-body-strong">{item.name}</span>
									<span class="text-caption text-text-muted">
										{#if "deleted_self" in item && item.deleted_self}
											{t("dashboard.deleted.by_player", {
												ago: timeAgo(item.deleted_at, Date.now(), locale(), t("common.just_now")),
												date: new Date(
													item.deleted_at + SELF_DELETE_PURGE_DAYS * DAY_MS
												).toLocaleDateString(locale())
											})}
										{:else}
											{t("dashboard.deleted.by", {
												name: nameOf(item.deleted_by),
												ago: timeAgo(item.deleted_at, Date.now(), locale(), t("common.just_now"))
											})}
										{/if}
									</span>
								</div>
								<Button
									size="sm"
									disabled={busy === item._id}
									onclick={() => restore(group.table, item._id, item.name)}
								>
									{t("dashboard.deleted.restore")}
								</Button>
								<Button
									size="sm"
									variant="ghost"
									class="text-error hover:bg-layer-3"
									disabled={busy === item._id}
									onclick={() => purge(group.table, item._id, item.name)}
								>
									{t("dashboard.deleted.purge")}
								</Button>
							</li>
						{/each}
					</ul>
				</Card>
			{/if}
		{/each}
	</div>
</div>
