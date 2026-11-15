<script lang="ts">
	import Button from "$comp/ui/button/button.svelte";
	import * as Dialog from "$comp/ui/dialog";
	import { answerConfirm, confirmState } from "$lib/confirm.svelte";

	const pending = $derived(confirmState.pending);
</script>

<!-- Mounted only while asking: bits-ui adds a dialog's portal to <body> when the component mounts,
     and dialogs share one z-index, so the later portal wins. Mounting on demand puts this one
     after any dialog already open (e.g. the setup editor asking to discard). -->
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
