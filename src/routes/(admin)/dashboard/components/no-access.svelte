<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import EmptyState from "./empty-state.svelte";
</script>

<div class="flex h-full items-center justify-center p-6">
	<EmptyState
		icon="lock"
		title={t("dashboard.no_access.title")}
		text={t("dashboard.no_access.text")}
	/>
</div>
