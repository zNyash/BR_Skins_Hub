<script lang="ts">
	import { fmtNumber, t } from "$lib/i18n/t.svelte";
	import { columnGlide } from "$lib/hooks/column-glide";
	import { useShowMore } from "$lib/hooks/show-more.svelte";
	import { PUBLIC_SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import { publicSkins } from "$lib/kept-list.svelte";
	import PageMeta from "$comp/page-meta.svelte";
	import { page } from "$app/state";
	import { SKINS_DESCRIPTION, staticMeta } from "$lib/meta";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import SkinCard from "$comp/skin/skin-card.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { useEntrance } from "$lib/entrance.svelte";

	let { data } = $props();

	const all = $derived(publicSkins.latest(data.skins));
	const q = useUrlQuery();
	const skins = useListQuery(() => all, PUBLIC_SKIN_LIST, q);
	// Draws 24 cards at a time: drawing every card at once is what made this page slow to appear.
	const shown = useShowMore(
		() => skins.results,
		() => [q.value]
	);
	const enter = useEntrance(() => q.value);
</script>

<PageMeta
	meta={staticMeta("public.nav.skins", SKINS_DESCRIPTION, page.url, t, "summary_large_image")}
/>
<!-- overflow-x-clip: skins gliding in from the right edge would flash a sideways scrollbar. -->
<main class="main overflow-x-clip">
	<section class="section">
		<h1 class="pb-2 text-page-title text-text">
			{t("public.nav.skins")}
			<span class="font-normal text-text-muted tabular-nums">{fmtNumber(all.length)}</span>
		</h1>
		<SearchToolbar
			list={skins}
			placeholder={t("public.skins.search_placeholder")}
			total={all.length}
			fieldClass="pointer-fine:h-9"
		/>
		{#if skins.results.length === 0 && q.value.trim()}
			<SearchEmpty noun="skins" query={q.value} onclear={() => (q.value = "")} />
		{/if}
		<div
			{@attach columnGlide}
			class="common-grid enter-rows"
			data-enter={enter.on ? "" : undefined}
		>
			{#each shown.shown as skin, i (skin._id)}
				<SkinCard {skin} players={skin.players} style="--i: {i}" />
			{/each}
		</div>
		{#if shown.remaining > 0}
			<Button variant="secondary" class="self-center" onclick={shown.more}>
				{t("public.load_more")}
				<span class="text-text-muted tabular-nums">
					{t("public.load_more_left", { count: shown.remaining })}
				</span>
			</Button>
		{/if}
	</section>
</main>
