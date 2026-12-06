<script lang="ts">
	import { useShowMore } from "$lib/hooks/show-more.svelte";
	import { SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
	import PageHeading from "$comp/page-heading.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import SkinCard from "$comp/skin/skin-card.svelte";
	import Button from "$comp/ui/button/button.svelte";

	let { data } = $props();

	const q = useUrlQuery();
	const skins = useListQuery(() => data.skins, SKIN_LIST, q);
	// Draws 24 cards at a time: drawing every card at once is what made this page slow to appear.
	const shown = useShowMore(
		() => skins.results,
		() => [q.value]
	);
</script>

<PageHeading title="Skins Listing" />
<main class="main">
	<section class="section">
		<SearchToolbar
			list={skins}
			placeholder="Search skins, e.g. downloads:>100"
			total={data.skins.length}
		/>
		<div class="common-grid">
			{#each shown.shown as skin (skin._id)}
				<SkinCard {skin} players={skin.players} />
			{/each}
		</div>
		{#if shown.remaining > 0}
			<Button variant="secondary" class="self-center" onclick={shown.more}>
				Load more <span class="text-text-muted tabular-nums">({shown.remaining} left)</span>
			</Button>
		{/if}
	</section>
</main>
