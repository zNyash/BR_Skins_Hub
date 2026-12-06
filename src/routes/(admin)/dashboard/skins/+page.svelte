<script lang="ts">
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { getSkinsList } from "../context";
	import EmptyState from "../components/empty-state.svelte";

	const ctx = getSkinsList();
</script>

<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	<EmptyState icon="palette" title="Select a skin">
		{#snippet action()}
			<Button onclick={ctx.openCreator}>
				<Icon name="plus" />
				New
			</Button>
		{/snippet}
	</EmptyState>
</div>
