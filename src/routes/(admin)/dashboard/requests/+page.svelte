<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import EmptyState from "../components/empty-state.svelte";
</script>

<!-- An empty list fills the page itself (the layout's empty state), so this is only the hint. -->
<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	<EmptyState icon="inbox" title={t("dashboard.requests.select")} />
</div>
