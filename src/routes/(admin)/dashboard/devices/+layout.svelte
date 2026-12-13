<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { goto, invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { DEVICE_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import { chipValue, setChip } from "$lib/search/edit";
	import FilterChips from "$comp/search/filter-chips.svelte";
	import { Icon } from "@brskins/ui/icon";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { setDevicesList } from "../context";
	import { DEVICE_FILTERS, syncSummary } from "../derive";
	import DeviceCreatorDialog from "../dialogs/device-creator-dialog.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { useGuard } from "$lib/unsaved/context.svelte";
	import DeviceRow from "./device-row.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);
	let syncing = $state(false);
	const chipIds = DEVICE_FILTERS.map((f) => f.id);

	const q = useUrlQuery();
	const listQuery = useListQuery(
		() => data.devices,
		{
			...DEVICE_LIST,
			href: (d) => deviceHref(d._id)
		},
		q
	);

	const summary = (run: typeof data.device_sync) => syncSummary(run, Date.now(), t, locale());
	const sync = $derived(summary(data.device_sync));

	// The chips count over the whole list, whatever the search says.
	const chips = $derived(
		DEVICE_FILTERS.map((f) => ({
			id: f.id,
			label: t(f.label),
			count: data.devices.filter(f.test).length
		}))
	);

	const guard = useGuard();

	// Opening the creator would navigate away from unsaved changes: point at the bar instead.
	function openCreator() {
		if (guard.allow()) creatorOpen = true;
	}

	// The sync runs in the background on Convex. The list reloads every few seconds until the sync
	// records its run, up to two minutes; the spinner keeps going until then.
	async function syncNow() {
		syncing = true;
		const ranBefore = data.device_sync?.ran_at ?? 0;
		try {
			await request("/api/devices/sync", { method: "POST" });
			for (let i = 0; i < 40; i++) {
				await new Promise((r) => setTimeout(r, 3000));
				await invalidate("app:devices");
				const run = data.device_sync;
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
		get results() {
			return listQuery.results;
		},
		openCreator,
		listHref: () => q.hrefWith(resolve("/dashboard/devices"))
	});
</script>

<!-- URLs here are resolve() plus a ?q= query string, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<ListPane
	hasItem={page.params.id !== undefined}
	onClose={() => goto(q.hrefWith(resolve("/dashboard/devices")))}
>
	{#snippet list()}
		{@render header()}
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
					{#if q.value.trim()}
						<SearchEmpty noun="devices" query={q.value} onclear={() => (q.value = "")} />
					{:else}
						<p class="p-4 text-center text-body text-text-muted">{t("dashboard.devices.empty")}</p>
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
			title={data.device_sync?.skipped.join("\n") || undefined}
		>
			{sync.text}
		</p>
		<SearchToolbar
			list={listQuery}
			placeholder={t("dashboard.devices.search")}
			total={data.devices.length}
		>
			<FilterChips
				label={t("dashboard.devices.filter")}
				{chips}
				value={chipValue(q.value, "type", chipIds)}
				total={data.devices.length}
				onchange={(id) => (q.value = setChip(q.value, "type", id))}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<DeviceCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(deviceHref(id))} />
