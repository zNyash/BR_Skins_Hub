<script lang="ts">
	import { playerPath } from "$lib/paths";
	import { PLAYER_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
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
				</ListRow>
			{/each}
		</div>
	</section>
</main>
