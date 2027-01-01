<script lang="ts">
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { AREAS, type Area } from "$convex/lib/activity";
	import { activityQuery, type ActivityFilters } from "$lib/activity";
	import type { TKey } from "$lib/i18n/dict";
	import { t } from "$lib/i18n/t.svelte";
	import * as Select from "@brskins/ui/primitives/select";
	import PageFrame from "../components/page-frame.svelte";
	import ActivityList from "./activity-list.svelte";

	let { data } = $props();

	const ALL = "all";
	const AREA_LABELS: Record<Area, TKey> = {
		requests: "dashboard.section.requests",
		reports: "dashboard.section.reports",
		setups: "dashboard.activity.area.setups",
		skins: "dashboard.section.skins",
		devices: "dashboard.section.devices",
		players: "dashboard.section.players",
		team: "dashboard.section.team"
	};

	const { person, area } = $derived(data.filters);
	const personName = $derived(
		person === undefined
			? t("dashboard.activity.everyone")
			: (data.people.find((p) => p.osu_id === person)?.name ?? String(person))
	);
	const areaName = $derived(t(area ? AREA_LABELS[area] : "dashboard.activity.everything"));

	function show(filters: ActivityFilters) {
		// resolve() plus a query string, which the rule can't follow.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(resolve("/dashboard/activity") + activityQuery(filters), {
			replaceState: true,
			keepFocus: true,
			noScroll: true
		});
	}
	const pickPerson = (value: string) =>
		show({ area, person: value === ALL ? undefined : Number(value) });
	const pickArea = (value: string) =>
		show({ person, area: value === ALL ? undefined : (value as Area) });

	const trigger = "min-w-0 flex-1 bg-layer-2 sm:max-w-48";
</script>

<PageFrame title={t("dashboard.section.activity")}>
	<div class="flex gap-2">
		<Select.Root type="single" value={String(person ?? ALL)} onValueChange={pickPerson}>
			<Select.Trigger
				class={trigger}
				aria-label={`${t("dashboard.activity.person")}: ${personName}`}
			>
				<span class="truncate">{personName}</span>
			</Select.Trigger>
			<Select.Content>
				<Select.Item value={ALL}>{t("dashboard.activity.everyone")}</Select.Item>
				{#each data.people as { osu_id, name } (osu_id)}
					<Select.Item value={String(osu_id)}>{name}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		<Select.Root type="single" value={area ?? ALL} onValueChange={pickArea}>
			<Select.Trigger class={trigger} aria-label={`${t("dashboard.activity.area")}: ${areaName}`}>
				<span class="truncate">{areaName}</span>
			</Select.Trigger>
			<Select.Content>
				<Select.Item value={ALL}>{t("dashboard.activity.everything")}</Select.Item>
				{#each AREAS as id (id)}
					<Select.Item value={id}>{t(AREA_LABELS[id])}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
	</div>

	{#key data.first}
		<ActivityList first={data.first} filters={data.filters} onClear={() => show({})} />
	{/key}
</PageFrame>
