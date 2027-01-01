<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { DEVICE_LABELS } from "$lib/setup/devices";
	import type { PickerDevice } from "$lib/setup/device-catalog";
	import type { Device } from "$lib/types";
	import DevicePicker from "$comp/setup/device-picker.svelte";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import type { LinkGroup } from "../setup-link-groups";

	type Props = {
		group: LinkGroup | null;
		devices: Device[];
		onClose: () => void;
	};

	let { group, devices, onClose }: Props = $props();

	let query = $state("");
	let isLinking = $state(false);

	const ofType = $derived(group ? devices.filter((d) => d.type === group.type) : []);
	const count = $derived(group?.cards.length ?? 0);

	async function link(device: PickerDevice) {
		if (!group || isLinking) return;
		isLinking = true;
		try {
			await request("/api/setup-links", {
				method: "POST",
				body: { device_id: device._id, cards: group.cards }
			});
			toast.success(
				t("dashboard.link.linked", {
					setups: t("dashboard.setups", { count }),
					device: device.name
				})
			);
			await invalidate("app:players");
			onClose();
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			isLinking = false;
		}
	}

	$effect.pre(() => {
		if (group)
			untrack(() => {
				query = "";
			});
	});
</script>

<Dialog.Root
	open={group !== null}
	onOpenChange={(next) => {
		if (!next) onClose();
	}}
>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-md">
		{#if group}
			<Dialog.Header>
				<Dialog.Title>{t("dashboard.link.title", { name: group.label })}</Dialog.Title>
				<Dialog.Description>
					{t("dashboard.setups", { count })} · {t(DEVICE_LABELS[group.type].one).toLowerCase()}
				</Dialog.Description>
			</Dialog.Header>

			<DevicePicker
				type={group.type}
				devices={ofType}
				bind:query
				inline={false}
				inputClass="bg-layer-2"
				pinned={group.closest?._id}
				onPick={link}
			/>
		{/if}
	</Dialog.Content>
</Dialog.Root>
