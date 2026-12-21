<script lang="ts">
	import type { FunctionReturnType } from "convex/server";
	import type { api } from "$convex/_generated/api";
	import { can } from "$convex/lib/roles";
	import { page } from "$app/state";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { REPORT_LABELS } from "$lib/reports";
	import { timeAgo } from "../format";
	import DecideForm from "./decide-form.svelte";

	type Report = FunctionReturnType<typeof api.reports.open>[number];

	let { report }: { report: Report } = $props();

	const DELETED = {
		player: "dashboard.reports.deleted_player",
		skin: "dashboard.reports.deleted_skin",
		device: "dashboard.reports.deleted_device"
	} as const;
	const STATUS = {
		resolved: "dashboard.reports.status.resolved",
		dismissed: "dashboard.reports.status.dismissed"
	} as const;

	// A device's page is its dashboard editor, which only staff who edit content can open.
	const linked = $derived(
		report.target !== null &&
			(report.target_type !== "device" || can(page.data.user?.role, "content.edit"))
	);
	const ago = (time: number) => timeAgo(time, Date.now(), locale(), t("common.just_now"));
</script>

<li class="flex flex-col gap-2 rounded-md bg-layer-2 p-3">
	<div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
		{#if report.target && linked}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
			<a href={report.target.path} class="text-body-strong underline-offset-4 hover:underline">
				{report.target.name}
			</a>
		{:else if report.target}
			<span class="text-body-strong">{report.target.name}</span>
		{:else}
			<span class="text-body-strong text-text-muted">{t(DELETED[report.target_type])}</span>
		{/if}
		<span class="text-caption text-text-muted">{t(REPORT_LABELS[report.reason])}</span>
	</div>
	{#if report.note}
		<p class="text-body break-words text-text-muted">{report.note}</p>
	{/if}
	<p class="text-caption text-text-muted">
		{t("dashboard.reports.reported_by", {
			name: report.reporter_name,
			time: ago(report._creationTime)
		})}
	</p>
	{#if report.status === "open"}
		<div class="flex gap-2">
			<DecideForm id={report._id} status="resolved" />
			<DecideForm id={report._id} status="dismissed" />
		</div>
	{:else}
		<p class="text-caption text-text-muted">
			{t("dashboard.reports.handled_by", {
				status: t(STATUS[report.status]),
				name: report.handler_name ?? "",
				time: ago(report.handled_at ?? report._creationTime)
			})}
		</p>
		{#if report.resolution_note}
			<p class="rounded-md bg-layer-3 p-2 text-caption break-words">{report.resolution_note}</p>
		{/if}
	{/if}
</li>
