<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import type { OtdFilter } from "$lib/setup/otd";
	import FilterChips from "./tablet-filter-chips.svelte";

	/** Under the tall slot's drawing: the filters, and the speed that has no tile there. */
	let {
		filters,
		speed
	}: { filters: OtdFilter[]; speed: { value: string; caption: string } | null } = $props();
</script>

<div class="flex items-center gap-3">
	<div class="min-w-0 flex-1">
		<FilterChips {filters} />
	</div>
	{#if speed}
		<span
			data-speed-line
			title={speed.caption}
			class="shrink-0 text-caption whitespace-nowrap text-text tabular-nums"
		>
			<span class="sr-only">{t("public.setup.speed")}</span>
			{speed.value}
			<span class="text-text-muted">px/mm</span>
		</span>
	{/if}
</div>
