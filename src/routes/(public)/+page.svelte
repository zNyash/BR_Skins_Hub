<script lang="ts">
	import { resolve } from "$app/paths";
	import PageHeading from "$comp/page-heading.svelte";
	import Avatar from "$comp/avatar.svelte";
	import ListRow from "$comp/list-row.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { PLAYER_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";

	let { data } = $props();
	const q = useUrlQuery();
	const players = useListQuery(() => data.players, PLAYER_LIST, q);
</script>

<PageHeading title="Players Listing" />
<main class="main">
	<section class="section">
		<SearchToolbar
			list={players}
			placeholder="Search players, e.g. sort:updated"
			total={data.players.length}
		/>
		<div class="common-grid">
			{#each players.results as player (player._id)}
				<ListRow
					href={resolve(`/(public)/player/[osuId]`, { osuId: String(player.osu_id) })}
					backgroundImage={player.cover_url}
				>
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
