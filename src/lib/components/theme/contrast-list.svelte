<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import type { ContrastRow } from "$lib/theme/contrast";

	let { rows }: { rows: ContrastRow[] } = $props();

	const failing = $derived(rows.filter((row) => !row.pass));
</script>

<div class="flex flex-col gap-1 border-t border-layer-2 pt-3">
	<span class="flex justify-between text-label text-text-muted">
		<span>{t("dashboard.theme.contrast")}</span>
		<span class="tabular-nums"
			>{t("dashboard.theme.contrast_pass", {
				pass: rows.length - failing.length,
				total: rows.length
			})}</span
		>
	</span>
	<ul class="flex flex-col gap-1">
		{#each failing as row (row.text + row.bg)}
			<li class="flex items-center gap-2 text-caption">
				<Icon name="triangle-alert" class="size-4 text-warning" />
				<span class="min-w-0 flex-1"
					>{t("dashboard.theme.contrast_pair", { text: row.text, bg: row.bg })}</span
				>
				<span class="tabular-nums"
					>{t("dashboard.theme.contrast_needs", { lc: String(row.lc), min: String(row.min) })}</span
				>
			</li>
		{/each}
	</ul>
</div>
