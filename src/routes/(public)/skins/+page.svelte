<script lang="ts">
	import PageHeading from "$comp/page-heading.svelte";
	import SearchToolbar from "$comp/search-toolbar.svelte";
	import SkinCard from "$comp/skin-card.svelte";
	import Button from "$comp/ui/button/button.svelte";
	import { useShowMore } from "$lib/hooks/show-more.svelte";
	import { SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";

	let { data } = $props();

	const skins = useListQuery(() => data.skins, SKIN_LIST);
	// Draws 24 cards at a time: drawing every card at once is what made this page slow to appear.
	const shown = useShowMore(
		() => skins.results,
		() => [skins.query, skins.sortBy, skins.orderBy]
	);

	export const snapshot = {
		capture: () => ({ query: skins.query, sortBy: skins.sortBy, orderBy: skins.orderBy }),
		restore: (value) => Object.assign(skins, value)
	};
</script>

<PageHeading title="Skins Listing" />
<main class="main">
	<section class="section">
		<SearchToolbar list={skins} placeholder="Search skins by name..." total={data.skins.length} />
		<div class="common-grid">
			{#each shown.shown as skin (skin._id)}
				<SkinCard {skin} />
			{/each}
		</div>
		{#if shown.remaining > 0}
			<Button variant="secondary" class="self-center" onclick={shown.more}>
				Load more <span class="text-text-muted tabular-nums">({shown.remaining} left)</span>
			</Button>
		{/if}
	</section>
</main>
