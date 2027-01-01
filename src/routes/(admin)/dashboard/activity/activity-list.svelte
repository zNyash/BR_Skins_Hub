<script lang="ts">
	import { tick } from "svelte";
	import { toast } from "svelte-sonner";
	import { activityQuery, type ActivityFilters } from "$lib/activity";
	import { request } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { Card } from "@brskins/ui/card";
	import { Button } from "@brskins/ui/primitives/button";
	import EmptyState from "../components/empty-state.svelte";
	import { groupByDay } from "./activity-days";
	import type { ActivityLine } from "./activity-line";
	import ActivityRow from "./activity-row.svelte";

	type LogPage = { page: ActivityLine[]; isDone: boolean; continueCursor: string };

	// The page makes a new list for each filter, so what was loaded here never mixes with another.
	let {
		first,
		filters,
		onClear
	}: { first: LogPage; filters: ActivityFilters; onClear: () => void } = $props();

	let older = $state.raw<LogPage[]>([]);
	let loading = $state(false);
	let list = $state<HTMLElement>();

	const pages = $derived([first, ...older]);
	const last = $derived(pages.at(-1)!);
	const lines = $derived(pages.flatMap((p) => p.page));
	const days = $derived(groupByDay(lines, Date.now(), locale()));
	const filtered = $derived(filters.person !== undefined || filters.area !== undefined);

	async function loadMore() {
		if (loading) return;
		loading = true;
		const shown = lines.length;
		try {
			const query = activityQuery(filters, last.continueCursor);
			older = [...older, await request<LogPage>(`/api/activity${query}`)];
			await tick();
			// The button moves down or goes away, so a keyboard goes on from the first new line.
			list?.querySelectorAll("li")[shown]?.focus({ preventScroll: true });
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			loading = false;
		}
	}
</script>

<Card>
	{#if lines.length === 0 && last.isDone}
		{#if filtered}
			<EmptyState icon="search-x" title={t("dashboard.activity.no_matches")}>
				{#snippet action()}
					<Button variant="secondary" onclick={onClear}>
						{t("dashboard.activity.clear_filters")}
					</Button>
				{/snippet}
			</EmptyState>
		{:else}
			<EmptyState
				icon="history"
				title={t("dashboard.activity.empty")}
				text={t("dashboard.activity.empty_text")}
			/>
		{/if}
	{:else}
		<div bind:this={list} class="flex flex-col gap-4">
			{#each days as { day, label, lines } (day)}
				<section class="flex flex-col gap-3" aria-labelledby="day-{day}">
					<h2 id="day-{day}" class="text-label text-text-muted">{label}</h2>
					<ul class="flex flex-col gap-3">
						{#each lines as line (line._id)}
							<ActivityRow {line} />
						{/each}
					</ul>
				</section>
			{/each}
		</div>
		{#if !last.isDone}
			<Button variant="secondary" class="self-center" onclick={loadMore} aria-disabled={loading}>
				{t(loading ? "dashboard.activity.loading" : "dashboard.activity.load_more")}
			</Button>
		{/if}
	{/if}
</Card>
