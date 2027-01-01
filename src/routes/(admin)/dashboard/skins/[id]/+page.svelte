<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { getSkinsList } from "../../context";
	import SkinForm from "./skin-form.svelte";
	import EmptyPanel from "../../components/empty-panel.svelte";

	let { data } = $props();

	const ctx = getSkinsList();
</script>

<!-- No item: a deleted skin or a mistyped id. -->
{#if data.item}
	<!-- A new skin gets a new form, so its draft starts from that skin. -->
	{#key data.item._id}
		<SkinForm skin={data.item} players={data.lists.players} skins={data.lists.skins} />
	{/key}
{:else}
	<EmptyPanel icon="search-x" title={t("dashboard.skins.gone")}>
		{#snippet action()}
			<Button variant="link" href={ctx.listHref()}>{t("dashboard.skins.back")}</Button>
		{/snippet}
	</EmptyPanel>
{/if}
