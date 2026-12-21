<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Card } from "@brskins/ui/card";
	import * as Tabs from "@brskins/ui/primitives/tabs";
	import EmptyState from "../components/empty-state.svelte";
	import ReportRow from "./report-row.svelte";

	let { data } = $props();

	let tab = $state("open");
</script>

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<h1 class="text-page-title">{t("dashboard.section.reports")}</h1>

		<Tabs.Root bind:value={tab} class="flex flex-col gap-4">
			<Tabs.List aria-label={t("dashboard.section.reports")}>
				<Tabs.Trigger value="open">
					{t("dashboard.reports.tab_open", { count: data.open.length })}
				</Tabs.Trigger>
				<Tabs.Trigger value="handled">{t("dashboard.reports.tab_handled")}</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="open">
				<Card level={2}>
					{#if data.open.length === 0}
						<EmptyState icon="circle-check" title={t("dashboard.reports.none_open")} />
					{:else}
						<ul class="flex flex-col gap-2">
							{#each data.open as report (report._id)}
								<ReportRow {report} />
							{/each}
						</ul>
					{/if}
				</Card>
			</Tabs.Content>

			<Tabs.Content value="handled">
				<Card level={2}>
					{#if data.handled.length === 0}
						<EmptyState icon="history" title={t("dashboard.reports.none_handled")} />
					{:else}
						<ul class="flex flex-col gap-2">
							{#each data.handled as report (report._id)}
								<ReportRow {report} />
							{/each}
						</ul>
					{/if}
				</Card>
			</Tabs.Content>
		</Tabs.Root>
	</div>
</div>
