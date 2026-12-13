<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import { chipValue, setChip } from "$lib/search/edit";
	import FilterChips from "$comp/search/filter-chips.svelte";
	import { Icon } from "@brskins/ui/icon";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { setSkinsList } from "../context";
	import { DASHBOARD_SKIN_LIST, SKIN_FILTERS } from "../derive";
	import SkinCreatorDialog from "../dialogs/skin-creator-dialog.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import SkinRow from "./skin-row.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);
	const chipIds = SKIN_FILTERS.map((f) => f.id);

	const q = useUrlQuery();
	const listQuery = useListQuery(
		() => data.skins,
		{
			...DASHBOARD_SKIN_LIST,
			href: (s) => skinHref(s._id)
		},
		q
	);

	// The chips count over the whole list, whatever the search says.
	const chips = $derived(
		SKIN_FILTERS.map((f) => ({
			id: f.id,
			label: t(f.label),
			count: data.skins.filter(f.test).length
		}))
	);

	const guard = useGuard();

	// Opening the creator would navigate away from unsaved changes: point at the bar instead.
	function openCreator() {
		if (guard.allow()) creatorOpen = true;
	}
	const skinHref = (id: string) => q.hrefWith(resolve(`/dashboard/skins/${id}`));

	setSkinsList({
		get results() {
			return listQuery.results;
		},
		openCreator,
		listHref: () => q.hrefWith(resolve("/dashboard/skins"))
	});
</script>

<!-- URLs here are resolve() plus a ?q= query string, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<ListPane
	hasItem={page.params.id !== undefined}
	onClose={() => goto(q.hrefWith(resolve("/dashboard/skins")))}
>
	{#snippet list()}
		{@render header()}
		<ul class="scroll-list flex min-h-0 flex-1 flex-col gap-2">
			{#each listQuery.results as skin (skin._id)}
				<li>
					<SkinRow {skin} href={skinHref(skin._id)} current={skin._id === page.params.id} />
				</li>
			{:else}
				<li>
					{#if q.value.trim()}
						<SearchEmpty noun="skins" query={q.value} onclear={() => (q.value = "")} />
					{:else}
						<p class="p-4 text-center text-body text-text-muted">{t("dashboard.skins.empty")}</p>
					{/if}
				</li>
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
			<h1 class="text-page-title">{t("dashboard.section.skins")}</h1>
			<Button onclick={openCreator}>
				<Icon name="plus" />
				{t("dashboard.new")}
			</Button>
		</div>
		<SearchToolbar
			list={listQuery}
			placeholder={t("dashboard.skins.search")}
			total={data.skins.length}
		>
			<FilterChips
				label={t("dashboard.skins.filter")}
				{chips}
				value={chipValue(q.value, "is", chipIds)}
				total={data.skins.length}
				onchange={(id) => (q.value = setChip(q.value, "is", id))}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<SkinCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(skinHref(id))} />
