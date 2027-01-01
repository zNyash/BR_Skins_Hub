<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { DEVICE_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import QueryChips from "../components/query-chips.svelte";
	import { Icon } from "@brskins/ui/icon";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { setDevicesList } from "../context";
	import { DEVICE_IMAGE_CHIPS, DEVICE_TYPE_CHIPS, countMatches } from "../chips";
	import { reloadDevices } from "../kept-lists.svelte";
	import { syncSummary } from "../format";
	import { type Chip } from "../chips";
	import DeviceCreatorDialog from "../dialogs/device-creator-dialog.svelte";
	import EmptyState from "../components/empty-state.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import DeviceRow from "./device-row.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);
	let syncing = $state(false);

	const q = useUrlQuery();
	const listQuery = useListQuery(
		() => data.lists.devices,
		{
			...DEVICE_LIST,
			href: (d) => deviceHref(d._id)
		},
		q
	);

	const summary = (run: typeof data.lists.device_sync) => syncSummary(run, Date.now(), t, locale());
	const sync = $derived(summary(data.lists.device_sync));

	// The chips count over the whole list, whatever the search says.
	// Type and image are two groups, each one at a time; together they combine.
	const counted = (list: readonly Chip[]) =>
		list.map((c) => ({
			...c,
			label: t(c.label),
			count: countMatches(data.lists.devices, c.token, DEVICE_LIST, undefined)
		}));
	const chips = $derived([
		{ chips: counted(DEVICE_TYPE_CHIPS) },
		{ chips: counted(DEVICE_IMAGE_CHIPS) }
	]);

	const guard = useGuard();

	// Opening the creator would navigate away from unsaved changes: point at the bar instead.
	function openCreator() {
		if (guard.allow()) creatorOpen = true;
	}

	// The sync runs in the background on Convex. The list reloads every few seconds until the sync
	// records its run, up to two minutes; the spinner keeps going until then.
	async function syncNow() {
		syncing = true;
		const ranBefore = data.lists.device_sync?.ran_at ?? 0;
		try {
			await request("/api/devices/sync", { method: "POST" });
			for (let i = 0; i < 40; i++) {
				await new Promise((r) => setTimeout(r, 3000));
				await reloadDevices();
				const run = data.lists.device_sync;
				if (run && run.ran_at !== ranBefore) {
					if (run.ok) toast.success(summary(run).text);
					else toast.error(summary(run).text);
					return;
				}
			}
			toast.error(t("dashboard.devices.sync_slow"));
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			syncing = false;
		}
	}
	const deviceHref = (id: string) => q.hrefWith(resolve(`/dashboard/devices/${id}`));

	setDevicesList({
		listHref: () => q.hrefWith(resolve("/dashboard/devices"))
	});
</script>

<!-- URLs here are resolve() plus a ?q= query string, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<ListPane
	hasItem={page.params.id !== undefined}
	empty={data.lists.devices.length === 0}
	onClose={() => goto(q.hrefWith(resolve("/dashboard/devices")))}
>
	{#snippet list()}
		{@render header()}
		{#if data.lists.devices.length === 0}
			<div class="flex min-h-0 flex-1 items-center justify-center rounded-xl bg-layer-1">
				<EmptyState icon="cpu" title={t("dashboard.devices.empty")} />
			</div>
		{:else}
			<ul class="scroll-list flex min-h-0 flex-1 flex-col gap-2">
				{#each listQuery.results as device (device._id)}
					<li>
						<DeviceRow
							{device}
							href={deviceHref(device._id)}
							current={device._id === page.params.id}
						/>
					</li>
				{:else}
					<li>
						<SearchEmpty noun="devices" query={q.value} onclear={() => (q.value = "")} />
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
			<h1 class="text-page-title">{t("dashboard.section.devices")}</h1>
			<div class="flex items-center gap-2">
				<Button variant="secondary" onclick={syncNow} disabled={syncing}>
					<Icon name="refresh-cw" class={syncing ? "animate-spin" : ""} />
					{t("dashboard.devices.sync_now")}
				</Button>
				<Button onclick={openCreator}>
					<Icon name="plus" />
					{t("dashboard.new")}
				</Button>
			</div>
		</div>
		<p
			class="text-caption {sync.error ? 'text-error' : 'text-text-muted'}"
			title={data.lists.device_sync?.skipped.join("\n") || undefined}
		>
			{sync.text}
		</p>
		<SearchToolbar
			list={listQuery}
			placeholder={t("dashboard.devices.search")}
			total={data.lists.devices.length}
		>
			<QueryChips
				label={t("dashboard.devices.filter")}
				groups={chips}
				query={q.value}
				onchange={(next) => (q.value = next)}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<DeviceCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(deviceHref(id))} />
