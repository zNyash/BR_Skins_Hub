<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import type { FunctionReturnType } from "convex/server";
	import type { api } from "$convex/_generated/api";
	import { request } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { REPORT_LABELS } from "$lib/reports";
	import { Card } from "@brskins/ui/card";
	import { Button } from "@brskins/ui/primitives/button";
	import { timeAgo } from "../derive";
	import EmptyState from "./empty-state.svelte";

	type Report = FunctionReturnType<typeof api.reports.mine>[number];

	// `open`: the review queue (Admins, Owner), with Resolve and Dismiss. Otherwise the reports this
	// person filed, with what happened to them.
	let { reports, review }: { reports: Report[]; review: boolean } = $props();

	let busy = $state<string | null>(null);

	async function decide(report: Report, status: "resolved" | "dismissed") {
		busy = report._id;
		try {
			await request(`/api/reports/${report._id}`, { method: "PATCH", body: { status } });
			await invalidate("app:reports");
			toast.success(
				t(
					status === "resolved"
						? "dashboard.reports.resolved_toast"
						: "dashboard.reports.status.dismissed"
				)
			);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = null;
		}
	}

	const STATUS = {
		open: "dashboard.reports.status.open",
		resolved: "dashboard.reports.status.resolved",
		dismissed: "dashboard.reports.status.dismissed"
	} as const;
</script>

<!-- eslint-disable svelte/no-navigation-without-resolve -->
<Card
	title={review ? t("dashboard.reports.title") : t("dashboard.reports.mine")}
	icon="flag"
	level={2}
>
	{#if reports.length === 0}
		<EmptyState
			icon="circle-check"
			title={review ? t("dashboard.reports.none_open") : t("dashboard.reports.none_mine")}
		/>
	{:else}
		<ul class="flex flex-col gap-2">
			{#each reports as report (report._id)}
				<li class="flex flex-col gap-2 rounded-md bg-layer-2 p-3">
					<div class="flex flex-wrap items-baseline gap-x-2 gap-y-1">
						{#if report.target}
							<a
								href={report.target.path}
								class="text-body-strong underline-offset-4 hover:underline"
							>
								{report.target.name}
							</a>
						{:else}
							<span class="text-body-strong text-text-muted"
								>{t(
									report.target_type === "player"
										? "dashboard.reports.deleted_player"
										: "dashboard.reports.deleted_skin"
								)}</span
							>
						{/if}
						<span class="text-caption text-text-muted">
							{t(REPORT_LABELS[report.reason])} · {timeAgo(
								report._creationTime,
								Date.now(),
								locale(),
								t("common.just_now")
							)}
						</span>
						{#if !review}
							<span class="ml-auto text-caption text-text-muted">{t(STATUS[report.status])}</span>
						{/if}
					</div>
					{#if report.note}
						<p class="text-body break-words text-text-muted">{report.note}</p>
					{/if}
					{#if review}
						<div class="flex gap-2">
							<Button
								size="sm"
								disabled={busy === report._id}
								onclick={() => decide(report, "resolved")}
							>
								{t("dashboard.reports.resolve")}
							</Button>
							<Button
								size="sm"
								variant="ghost"
								class="hover:bg-layer-3"
								disabled={busy === report._id}
								onclick={() => decide(report, "dismissed")}
							>
								{t("dashboard.reports.dismiss")}
							</Button>
						</div>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</Card>
