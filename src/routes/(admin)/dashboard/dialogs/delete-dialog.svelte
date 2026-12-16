<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";

	type Props = {
		open: boolean;
		name: string;
		kind: "player" | "skin" | "device";
		/** Closes the dialog when it resolves; a rejection is shown as a toast and keeps it open. */
		onConfirm: () => Promise<void>;
	};

	let { open = $bindable(), name, kind, onConfirm }: Props = $props();

	let isDeleting = $state(false);

	// Split around the name, so it can be bold wherever the language puts it.
	const [before, after] = $derived(
		t(`dashboard.delete_dialog.text.${kind}`, { name: "\u0000" }).split("\u0000")
	);

	async function confirm() {
		if (isDeleting) return;

		isDeleting = true;
		try {
			await onConfirm();
			open = false;
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			isDeleting = false;
		}
	}
</script>

<Dialog.Root bind:open>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-sm">
		<Dialog.Header>
			<Dialog.Title>{t(`dashboard.delete_dialog.title.${kind}`)}</Dialog.Title>
			<Dialog.Description>
				{before}<strong class="text-text">{name}</strong>{after}
			</Dialog.Description>
		</Dialog.Header>

		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
				{/snippet}
			</Dialog.Close>
			<Button type="button" variant="destructive" disabled={isDeleting} onclick={confirm}>
				{#if isDeleting}
					<Icon name="loader-circle" class="animate-spin" />
					{t("dashboard.delete_dialog.deleting")}
				{:else}
					<Icon name="trash" />
					{t("dashboard.delete")}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
