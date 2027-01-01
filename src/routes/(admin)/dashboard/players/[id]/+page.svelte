<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { getPlayersList } from "../../context";
	import PlayerForm from "./player-form.svelte";
	import EmptyPanel from "../../components/empty-panel.svelte";

	let { data } = $props();

	const ctx = getPlayersList();
</script>

<!-- No item: a deleted player or a mistyped id. -->
{#if data.item}
	<!-- A new player gets a new form, so its draft starts from that player. -->
	{#key data.item.player._id}
		<PlayerForm item={data.item} players={data.lists.players} skins={data.lists.skins} />
	{/key}
{:else}
	<EmptyPanel icon="search-x" title={t("dashboard.players.gone")}>
		{#snippet action()}
			<Button variant="link" href={ctx.listHref()}>{t("dashboard.players.back")}</Button>
		{/snippet}
	</EmptyPanel>
{/if}
