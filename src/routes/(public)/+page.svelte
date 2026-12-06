<script lang="ts">
	import { playerPath } from "$lib/paths";
	import { PLAYER_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
	import { CARD_IDS, presentCards } from "$lib/setup/setup";
	import Icon from "$comp/icon.svelte";
	import { CARD_INFO } from "./player/[osuId]/components/setup-panel.svelte";
	import PageHeading from "$comp/page-heading.svelte";
	import Avatar from "$comp/avatar.svelte";
	import ListRow from "$comp/list-row.svelte";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";

	let { data } = $props();

	const q = useUrlQuery();
	const players = useListQuery(() => data.players, PLAYER_LIST, q);
</script>

<PageHeading title="Players Listing" />
<main class="main">
	<section class="section">
		<SearchToolbar list={players} placeholder="Search players" total={data.players.length} />
		{#if players.results.length === 0 && q.value.trim()}
			<SearchEmpty noun="players" query={q.value} onclear={() => (q.value = "")} />
		{/if}
		<div class="common-grid">
			{#each players.results as player (player._id)}
				<ListRow href={playerPath(player.osu_id)} backgroundImage={player.cover_url}>
					{#snippet leading()}
						<Avatar size="sm" osuId={player.osu_id} />
					{/snippet}
					{@const caption = players.caption(player)}
					<p class="flex min-w-0 items-baseline gap-2">
						<span class="truncate text-name text-text">{player.name}</span>
						{#if caption}
							<span class="shrink-0 text-caption text-text-muted">{caption}</span>
						{/if}
					</p>
					{#snippet trailing()}
						{@const cards = CARD_IDS.filter((id) => presentCards(player.setup).has(id))}
						<div class="flex flex-col items-end gap-1">
							<span>{player.skin_count} {player.skin_count === 1 ? "skin" : "skins"}</span>
							{#if cards.length > 0}
								<!-- Which setup cards the player filled, in the Setup tab's order. -->
								<span
									class="flex items-center gap-1"
									aria-label="Setup: {cards.map((id) => CARD_INFO[id].title).join(', ')}"
									role="img"
								>
									{#each cards as id (id)}
										<span title={CARD_INFO[id].title}>
											<Icon name={CARD_INFO[id].icon} class="size-3.5" />
										</span>
									{/each}
								</span>
							{/if}
						</div>
					{/snippet}
				</ListRow>
			{/each}
		</div>
	</section>
</main>
