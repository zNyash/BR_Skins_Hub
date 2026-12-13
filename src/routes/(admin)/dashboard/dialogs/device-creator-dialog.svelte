<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import type { Id } from "$convex/_generated/dataModel";
	import type { DeviceType } from "$convex/validators";
	import { request } from "$lib/api";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { Input } from "@brskins/ui/primitives/input";
	import TypeSelect from "../devices/type-select.svelte";

	type Props = {
		open: boolean;
		onCreated: (deviceId: Id<"devices">) => void;
		initial?: { name: string; type: DeviceType };
	};

	let { open = $bindable(), onCreated, initial }: Props = $props();

	let name = $state("");
	let type = $state<DeviceType>("tablet");
	let isCreating = $state(false);

	const nameValid = $derived(name.trim().length > 0);

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!nameValid || isCreating) return;

		isCreating = true;
		try {
			const { id } = await request<{ id: Id<"devices"> }>("/api/devices", {
				method: "POST",
				body: { name: name.trim(), type }
			});
			toast.success(t("dashboard.new_device.created"));
			// Reload the list first, so the editor can find the new device.
			await invalidate("app:devices");
			open = false;
			onCreated(id);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			isCreating = false;
		}
	}

	// Each opening starts fresh, whether from a trigger or from a bound `open`.
	$effect.pre(() => {
		if (open)
			untrack(() => {
				name = initial?.name ?? "";
				type = initial?.type ?? "tablet";
			});
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-md">
		<Dialog.Header>
			<Dialog.Title>{t("dashboard.new_device.title")}</Dialog.Title>
			<Dialog.Description>{t("dashboard.new_device.text")}</Dialog.Description>
		</Dialog.Header>

		<form id="device-creator-form" class="grid grid-cols-2 gap-3" onsubmit={handleSubmit}>
			<div class="flex flex-col gap-2">
				<label for="create_device_name" class="text-label">{t("dashboard.name")}</label>
				<Input id="create_device_name" class="bg-layer-2" autocomplete="off" bind:value={name} />
			</div>
			<div class="flex flex-col gap-2">
				<label for="create_device_type" class="text-label">{t("dashboard.type")}</label>
				<TypeSelect id="create_device_type" bind:value={type} />
			</div>
		</form>

		<Dialog.Footer>
			<Dialog.Close>
				{#snippet child({ props })}
					<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
				{/snippet}
			</Dialog.Close>
			<Button form="device-creator-form" type="submit" disabled={!nameValid || isCreating}>
				{#if isCreating}
					<Icon name="loader-circle" class="animate-spin" />
					{t("dashboard.creating")}
				{:else}
					<Icon name="plus" />
					{t("dashboard.create")}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
