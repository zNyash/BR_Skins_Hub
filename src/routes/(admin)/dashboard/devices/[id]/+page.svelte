<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { page } from "$app/state";
	import { Button } from "@brskins/ui/primitives/button";
	import { getDevicesList } from "../../context";
	import DeviceForm from "./device-form.svelte";
	import EmptyPanel from "../../components/empty-panel.svelte";

	let { data } = $props();

	const ctx = getDevicesList();

	// Looked up in the layout's data, so a deleted device or a mistyped id lands on "not found".
	const device = $derived(data.lists.devices.find((d) => d._id === page.params.id));
</script>

{#if device}
	<!-- A new device gets a new form, so its draft starts from that device. -->
	{#key device._id}
		<DeviceForm {device} />
	{/key}
{:else}
	<EmptyPanel icon="search-x" title={t("dashboard.devices.gone")}>
		{#snippet action()}
			<Button variant="link" href={ctx.listHref()}>{t("dashboard.devices.back")}</Button>
		{/snippet}
	</EmptyPanel>
{/if}
