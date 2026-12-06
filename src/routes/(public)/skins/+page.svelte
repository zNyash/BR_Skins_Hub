<script lang="ts">
	import { useShowMore } from "$lib/hooks/show-more.svelte";
	import { PUBLIC_SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
	import PageHeading from "$comp/page-heading.svelte";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import SkinCard from "$comp/skin/skin-card.svelte";
	import { Button } from "@brskins/ui/primitives/button";

	let { data } = $props();

	const q = useUrlQuery();
	const skins = useListQuery(() => data.skins, PUBLIC_SKIN_LIST, q);
	// Draws 24 cards at a time: drawing every card at once is what made this page slow to appear.
	const shown = useShowMore(
		() => skins.results,
		() => [q.value]
	);
</script>

<PageHeading title="Skins Listing" />
<main class="main">
	<section class="section">
		<SearchToolbar list={skins} placeholder="Search skins" total={data.skins.length} />
		{#if skins.results.length === 0 && q.value.trim()}
			<SearchEmpty noun="skins" query={q.value} onclear={() => (q.value = "")} />
		{/if}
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
