<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { page } from "$app/state";
	import { Button } from "@brskins/ui/primitives/button";
	import { getPlayersList } from "../../context";
	import EmptyState from "../../components/empty-state.svelte";
	import PlayerForm from "./player-form.svelte";

	let { data } = $props();

	const ctx = getPlayersList();

	// Looked up in the layout's data, so a deleted player or a mistyped id lands on "not found".
	const player = $derived(data.players.find((p) => p._id === page.params.id));
</script>

{#if player}
	<!-- A new player gets a new form, so its draft starts from that player. -->
	{#key player._id}
		<PlayerForm {player} players={data.players} skins={data.skins} />
	{/key}
{:else}
	<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
		<EmptyState icon="search-x" title={t("dashboard.players.gone")}>
			{#snippet action()}
				<Button variant="link" href={ctx.listHref()}>{t("dashboard.players.back")}</Button>
			{/snippet}
		</EmptyState>
	</div>
{/if}
