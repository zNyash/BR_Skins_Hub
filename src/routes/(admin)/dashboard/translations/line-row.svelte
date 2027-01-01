<script lang="ts">
	import { RelativeTime } from "@brskins/ui/relative-time";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { intlLocale } from "$lib/i18n/core";
	import type { Line } from "$lib/i18n/review";
	import { locale, t } from "$lib/i18n/t.svelte";
	import FixField from "./fix-field.svelte";

	let {
		line,
		editEnglish,
		nameOf
	}: { line: Line; editEnglish: boolean; nameOf: (osuId: number) => string } = $props();

	const BADGE = {
		waiting: { variant: "soft", key: "translations.filter.waiting" },
		out_of_date: { variant: "warning", key: "translations.filter.out_of_date" },
		untranslated: { variant: "accent", key: "translations.filter.untranslated" }
	} as const;
	const badge = $derived(line.status === "plain" ? null : BADGE[line.status]);
</script>

<article class="flex flex-col gap-3 rounded-lg bg-layer-1 p-4" data-key={line.key}>
	<header class="flex flex-wrap items-center gap-2">
		<code class="min-w-0 font-mono text-caption break-all text-text-muted">{line.key}</code>
		{#if badge}
			<Badge variant={badge.variant}>{t(badge.key)}</Badge>
		{/if}
		{#if line.by !== undefined && line.at !== undefined}
			<span class="ml-auto text-caption text-text-muted">
				{t("translations.fixed_by", { name: nameOf(line.by) })} ·
				<RelativeTime
					timestamp={line.at}
					locale={intlLocale(locale())}
					justNowLabel={t("common.just_now")}
				/>
			</span>
		{/if}
	</header>
	<p class="text-caption text-text-muted">{line.note}</p>
	{#if line.status === "out_of_date"}
		<p class="text-caption text-warning">{t("translations.out_of_date_hint")}</p>
	{/if}
	<div class="grid gap-4 md:grid-cols-2">
		<FixField
			lineKey={line.key}
			lang="en"
			label={t("translations.english")}
			repo={line.en}
			fixed={line.fixedEn}
			history={line.history.en}
			editable={editEnglish || line.outOfDate.en}
			stale={line.outOfDate.en}
			{nameOf}
		/>
		<FixField
			lineKey={line.key}
			lang="pt"
			label={t("translations.portuguese")}
			repo={line.pt}
			fixed={line.fixedPt}
			history={line.history.pt}
			editable
			stale={line.outOfDate.pt}
			{nameOf}
		/>
	</div>
</article>
