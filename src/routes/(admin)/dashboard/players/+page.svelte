<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { getPlayersList } from "../context";
	import EmptyState from "../components/empty-state.svelte";

	const ctx = getPlayersList();
</script>

<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	<EmptyState icon="users" title={t("dashboard.players.select")}>
		{#snippet action()}
			<Button onclick={ctx.openCreator}>
				<Icon name="plus" />
				{t("dashboard.new")}
			</Button>
		{/snippet}
	</EmptyState>
</div>
