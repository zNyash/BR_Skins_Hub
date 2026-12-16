<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import EmptyState from "../components/empty-state.svelte";

	let { data } = $props();
</script>

<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	{#if data.requests.length === 0}
		<EmptyState
			icon="inbox"
			title={t("dashboard.requests.empty")}
			text={t("dashboard.requests.empty_text")}
		/>
	{:else}
		<EmptyState icon="inbox" title={t("dashboard.requests.select")} />
	{/if}
</div>
