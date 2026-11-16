<script module lang="ts">
	import type { Doc, Id } from "$convex/_generated/dataModel";

	/** What the editor pages read from this layout (the stepper walks the filtered, sorted list). */
	export type PlayersContext = {
		results: Doc<"players">[];
		skinCounts: Map<Id<"players">, number>;
		openCreator: () => void;
		listHref: () => string;
	};
</script>

<script lang="ts">
	import { setContext } from "svelte";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import FilterChips from "$comp/search/filter-chips.svelte";
	import Icon from "$comp/icon.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import Button from "$comp/ui/button/button.svelte";
	import { useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
	import { chipValue, setChip } from "$lib/search/edit";
	import { DASHBOARD_PLAYER_LIST, PLAYER_FILTERS, skinCountByPlayer } from "../derive";
	import PlayerCreatorDialog from "../dialogs/player-creator-dialog.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { unsaved } from "../unsaved.svelte";
	import PlayerRow from "./player-row.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);

	// Opening the creator would navigate away from unsaved changes: point at the bar instead.
	function openCreator() {
		if (unsaved.dirty || unsaved.saving) unsaved.shake();
		else creatorOpen = true;
	}

	const skinCounts = $derived(skinCountByPlayer(data.skins));

	// The chips count over the whole list, whatever the search says.
	const chips = $derived.by(() => {
		const ctx = { skinCounts, now: Date.now() };
		return PLAYER_FILTERS.map((f) => ({
			id: f.id,
			label: f.label,
			count: data.players.filter((p) => f.test(p, ctx)).length
		}));
	});
	const chipIds = PLAYER_FILTERS.map((f) => f.id);

	// The query follows you between players (`?q=` on every link); the tab resets so a new player
	// opens on Profile.
	const q = useUrlQuery();
	// The editor reads it for its tab links (page.url lags behind typing).
	setContext("dashboard-query", q);
	const playerHref = (id: string) => q.hrefWith(resolve(`/dashboard/players/${id}`));
	const listQuery = useListQuery(
		() => data.players,
		{
			...DASHBOARD_PLAYER_LIST,
			href: (p) => playerHref(p._id)
		},
		q,
		() => ({ skinCounts, now: Date.now() })
	);

	setContext<PlayersContext>("players-list", {
		get results() {
			return listQuery.results;
		},
		get skinCounts() {
			return skinCounts;
		},
		openCreator,
		listHref: () => q.hrefWith(resolve("/dashboard/players"))
	});
</script>

<!-- URLs here are resolve() plus a ?q= query string, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<ListPane
	hasItem={page.params.id !== undefined}
	onClose={() => goto(q.hrefWith(resolve("/dashboard/players")))}
>
	{#snippet list()}
		{@render header()}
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
				<li class="p-4 text-center text-body text-text-muted">No players match.</li>
			{/each}
		</ul>
	{/snippet}
	{#snippet editor()}
		{@render children()}
	{/snippet}
</ListPane>

{#snippet header()}
	<div class="flex shrink-0 flex-col gap-3">
		<div class="flex items-center justify-between gap-3">
			<h1 class="text-page-title">Players</h1>
			<Button onclick={openCreator}>
				<Icon name="plus" />
				New
			</Button>
		</div>
		<SearchToolbar list={listQuery} placeholder="Search players" total={data.players.length}>
			<FilterChips
				label="Filter players"
				{chips}
				value={chipValue(q.value, "is", chipIds)}
				total={data.players.length}
				onchange={(id) => (q.value = setChip(q.value, "is", id))}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<PlayerCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(playerHref(id))} />
