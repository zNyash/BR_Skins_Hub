<script lang="ts">
	import { ConfirmDialog } from "@brskins/ui/confirm-dialog";
	import * as Dialog from "@brskins/ui/primitives/dialog";

	// Like the app: the confirm dialog mounts first (root layout), an editor dialog later (a page).
	let editorMounted = $state(false);
</script>

<ConfirmDialog />
<button type="button" onclick={() => (editorMounted = true)}>Mount editor</button>
{#if editorMounted}
	<Dialog.Root open>
		<Dialog.Content showCloseButton={false}>
			<Dialog.Title>Editor</Dialog.Title>
		</Dialog.Content>
	</Dialog.Root>
{/if}
