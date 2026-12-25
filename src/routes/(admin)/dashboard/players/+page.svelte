<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import EmptyState from "../components/empty-state.svelte";
</script>

<!-- The list's header has the New button, so the hint doesn't repeat it. -->
<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	<EmptyState icon="users" title={t("dashboard.players.select")} />
</div>
