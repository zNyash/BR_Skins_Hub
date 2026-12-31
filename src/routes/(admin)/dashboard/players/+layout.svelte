<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { goto, invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import QueryChips from "$comp/search/query-chips.svelte";
	import { Icon } from "@brskins/ui/icon";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { setPlayersList } from "../context";
	import { DASHBOARD_PLAYER_LIST, skinCountByPlayer } from "../lists";
	import { PLAYER_CHIPS, countMatches } from "../chips";
	import PlayerCreatorDialog from "../dialogs/player-creator-dialog.svelte";
	import EmptyState from "../components/empty-state.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import PlayerRow from "./player-row.svelte";
	import { syncAllPlayers, syncRun } from "./sync-run.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);

	// The tab resets so a new player opens on Profile.
	const q = useUrlQuery();
	const listQuery = useListQuery(
		() => data.players,
		{
			...DASHBOARD_PLAYER_LIST,
			href: (p) => playerHref(p._id)
		},
		q,
		() => ({ skinCounts, now: Date.now() })
	);

	const skinCounts = $derived(skinCountByPlayer(data.skins));

	// The chips count over the whole list, whatever the search says.
	const chips = $derived.by(() => {
		const ctx = { skinCounts, now: Date.now() };
		const chips = PLAYER_CHIPS.map((c) => ({
			...c,
			label: t(c.label),
			count: countMatches(data.players, c.token, DASHBOARD_PLAYER_LIST, ctx)
		}));
		return [{ chips }];
	});

	const guard = useGuard();

	// Opening the creator would navigate away from unsaved changes: point at the bar instead.
	function openCreator() {
		if (guard.allow()) creatorOpen = true;
	}

	// A reload mid-edit would compare the edits with data they weren't made from. Saving them
	// reloads the list anyway.
	const reloadPlayers = async () => {
		if (!guard.dirty) await invalidate("app:players");
	};

	const playerHref = (id: string) => q.hrefWith(resolve(`/dashboard/players/${id}`));

	setPlayersList({
		get results() {
			return listQuery.results;
		},
		get skinCounts() {
			return skinCounts;
		},
		listHref: () => q.hrefWith(resolve("/dashboard/players"))
	});
</script>

<!-- URLs here are resolve() plus a ?q= query string, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<ListPane
	hasItem={page.params.id !== undefined}
	empty={data.players.length === 0}
	onClose={() => goto(q.hrefWith(resolve("/dashboard/players")))}
>
	{#snippet list()}
		{@render header()}
		{#if data.players.length === 0}
			<div class="flex min-h-0 flex-1 items-center justify-center rounded-xl bg-layer-1">
				<EmptyState icon="users" title={t("dashboard.players.empty")} />
			</div>
		{:else}
			<ul class="scroll-list flex min-h-0 flex-1 flex-col gap-2">
				{#each listQuery.results as player (player._id)}
					<li>
						<PlayerRow
							{player}
							href={playerHref(player._id)}
							skinCount={skinCounts.get(player._id) ?? 0}
							current={player._id === page.params.id}
							caption={listQuery.caption(player)}
						/>
					</li>
				{:else}
					<li>
						<SearchEmpty noun="players" query={q.value} onclear={() => (q.value = "")} />
					</li>
				{/each}
			</ul>
		{/if}
	{/snippet}
	{#snippet editor()}
		{@render children()}
	{/snippet}
</ListPane>

{#snippet header()}
	<div class="flex shrink-0 flex-col gap-3">
		<div class="flex flex-wrap items-center justify-between gap-3">
			<h1 class="text-page-title">{t("dashboard.section.players")}</h1>
			<div class="flex items-center gap-2">
				<Button
					variant="secondary"
					class="tabular-nums"
					onclick={() => syncAllPlayers(data.players, reloadPlayers)}
					disabled={syncRun.running || data.players.length === 0}
					aria-label={syncRun.running
						? t("dashboard.players.sync_all.running", { done: syncRun.done, total: syncRun.total })
						: undefined}
				>
					<Icon name="refresh-cw" class={syncRun.running ? "animate-spin" : ""} />
					<!-- The progress sits over the hidden label, so the button keeps its width and the header
					     never rearranges mid-sync. -->
					<span class="grid *:col-start-1 *:row-start-1">
						<span class={{ invisible: syncRun.running }}>{t("dashboard.players.sync_all")}</span>
						{#if syncRun.running}
							<span>{syncRun.done}/{syncRun.total}</span>
						{/if}
					</span>
				</Button>
				<Button onclick={openCreator}>
					<Icon name="plus" />
					{t("dashboard.new")}
				</Button>
			</div>
		</div>
		<SearchToolbar
			list={listQuery}
			placeholder={t("dashboard.players.search")}
			total={data.players.length}
		>
			<QueryChips
				label={t("dashboard.players.filter")}
				groups={chips}
				query={q.value}
				onchange={(next) => (q.value = next)}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<PlayerCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(playerHref(id))} />
