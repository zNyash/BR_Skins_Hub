<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { getDevicesList } from "../context";
	import EmptyState from "../components/empty-state.svelte";

	const ctx = getDevicesList();
</script>

<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	<EmptyState icon="cpu" title={t("dashboard.devices.select")}>
		{#snippet action()}
			<Button onclick={ctx.openCreator}>
				<Icon name="plus" />
				{t("dashboard.new")}
			</Button>
		{/snippet}
	</EmptyState>
</div>
