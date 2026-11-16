<script module lang="ts">
	import type { Device } from "$lib/types";

	/** What the editor pages read from this layout (the stepper walks the filtered, sorted list). */
	export type DevicesContext = {
		results: Device[];
		openCreator: () => void;
		listHref: () => string;
	};
</script>

<script lang="ts">
	import { setContext } from "svelte";
	import { toast } from "svelte-sonner";
	import { goto, invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import FilterChips from "$comp/search/filter-chips.svelte";
	import Icon from "$comp/icon.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import Button from "$comp/ui/button/button.svelte";
	import { request } from "$lib/api";
	import { DEVICE_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
	import { chipValue, setChip } from "$lib/search/edit";
	import { DEVICE_FILTERS, syncSummary } from "../derive";
	import DeviceCreatorDialog from "../dialogs/device-creator-dialog.svelte";
	import ListPane from "../components/list-pane.svelte";
	import { unsaved } from "../unsaved.svelte";
	import DeviceRow from "./device-row.svelte";

	let { data, children } = $props();

	let creatorOpen = $state(false);
	let syncing = $state(false);

	// Opening the creator would navigate away from unsaved changes: point at the bar instead.
	function openCreator() {
		if (unsaved.dirty || unsaved.saving) unsaved.shake();
		else creatorOpen = true;
	}

	/** Starts the sync in the background; the list reloads once, a few seconds later, to show it. */
	async function syncNow() {
		syncing = true;
		try {
			await request("/api/devices/sync", { method: "POST" });
			toast.success("Sync started");
			setTimeout(() => invalidate("app:devices"), 5000);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			syncing = false;
		}
	}

	const sync = $derived(syncSummary(data.deviceSync, Date.now()));

	// The chips count over the whole list, whatever the search says.
	const chips = $derived(
		DEVICE_FILTERS.map((f) => ({
			id: f.id,
			label: f.label,
			count: data.devices.filter(f.test).length
		}))
	);
	const chipIds = DEVICE_FILTERS.map((f) => f.id);

	// The query follows you between devices (`?q=` on every link).
	const q = useUrlQuery();
	// The editor reads it for its tab links (page.url lags behind typing).
	setContext("dashboard-query", q);
	const deviceHref = (id: string) => q.hrefWith(resolve(`/dashboard/devices/${id}`));
	const listQuery = useListQuery(
		() => data.devices,
		{
			...DEVICE_LIST,
			href: (d) => deviceHref(d._id)
		},
		q
	);

	setContext<DevicesContext>("devices-list", {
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
				<li class="p-4 text-center text-body text-text-muted">No devices match.</li>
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
			<h1 class="text-page-title">Devices</h1>
			<div class="flex items-center gap-2">
				<Button variant="secondary" onclick={syncNow} disabled={syncing}>
					<Icon name="refresh-cw" class={syncing ? "animate-spin" : ""} />
					Sync now
				</Button>
				<Button onclick={openCreator}>
					<Icon name="plus" />
					New
				</Button>
			</div>
		</div>
		<p
			class="text-caption {sync.error ? 'text-error' : 'text-text-muted'}"
			title={data.deviceSync?.skipped.join("\n") || undefined}
		>
			{sync.text}
		</p>
		<SearchToolbar list={listQuery} placeholder="Search devices" total={data.devices.length}>
			<FilterChips
				label="Filter devices"
				{chips}
				value={chipValue(q.value, "type", chipIds)}
				total={data.devices.length}
				onchange={(id) => (q.value = setChip(q.value, "type", id))}
			/>
		</SearchToolbar>
	</div>
{/snippet}

<DeviceCreatorDialog bind:open={creatorOpen} onCreated={(id) => goto(deviceHref(id))} />
