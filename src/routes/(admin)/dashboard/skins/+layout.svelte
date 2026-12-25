<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import QueryChips from "$comp/search/query-chips.svelte";
	import { Icon } from "@brskins/ui/icon";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { setSkinsList } from "../context";
	import { DASHBOARD_SKIN_LIST } from "../lists";
	import { SKIN_CHIPS, countMatches } from "../chips";
	import SkinCreatorDialog from "../dialogs/skin-creator-dialog.svelte";
	import EmptyState from "../components/empty-state.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import SkinRow from "./skin-row.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);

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
	const chips = $derived([
		{
			chips: SKIN_CHIPS.map((c) => ({
				...c,
				label: t(c.label),
				count: countMatches(data.skins, c.token, DASHBOARD_SKIN_LIST, undefined)
			}))
		}
	]);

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
		listHref: () => q.hrefWith(resolve("/dashboard/skins"))
	});
</script>

<!-- URLs here are resolve() plus a ?q= query string, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<ListPane
	hasItem={page.params.id !== undefined}
	empty={data.skins.length === 0}
	onClose={() => goto(q.hrefWith(resolve("/dashboard/skins")))}
>
	{#snippet list()}
		{@render header()}
		{#if data.skins.length === 0}
			<div class="flex min-h-0 flex-1 items-center justify-center rounded-xl bg-layer-1">
				<EmptyState icon="palette" title={t("dashboard.skins.empty")} />
			</div>
		{:else}
			<ul class="scroll-list flex min-h-0 flex-1 flex-col gap-2">
				{#each listQuery.results as skin (skin._id)}
					<li>
						<SkinRow {skin} href={skinHref(skin._id)} current={skin._id === page.params.id} />
					</li>
				{:else}
					<li>
						<SearchEmpty noun="skins" query={q.value} onclear={() => (q.value = "")} />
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
			<QueryChips
				label={t("dashboard.skins.filter")}
				groups={chips}
				query={q.value}
				onchange={(next) => (q.value = next)}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<SkinCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(skinHref(id))} />
