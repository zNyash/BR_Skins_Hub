<script lang="ts">
	import { answerConfirm, confirmState } from "$lib/confirm.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";

	const pending = $derived(confirmState.pending);
</script>

<!-- Only added to the page while asking. All dialogs share one layer, so the one added last shows
     on top: this way the question appears above a dialog that's already open (e.g. the setup
     editor asking to discard). -->
{#if pending}
	<Dialog.Root
		open
		onOpenChange={(open) => {
			if (!open) answerConfirm(false);
		}}
	>
		<Dialog.Content class="bg-layer-1 sm:max-w-sm" showCloseButton={false}>
			<Dialog.Header>
				<Dialog.Title>{pending.title}</Dialog.Title>
				{#if pending.description}
					<Dialog.Description>{pending.description}</Dialog.Description>
				{/if}
			</Dialog.Header>
			<Dialog.Footer>
				<Button variant="secondary" onclick={() => answerConfirm(false)}>
					{pending.cancelLabel ?? "Cancel"}
				</Button>
				<Button
					variant={pending.destructive ? "destructive" : "default"}
					onclick={() => answerConfirm(true)}
				>
					{pending.confirmLabel ?? "Confirm"}
				</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
{/if}
