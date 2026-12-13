<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { page } from "$app/state";
	import { Button } from "@brskins/ui/primitives/button";
	import { getSkinsList } from "../../context";
	import EmptyState from "../../components/empty-state.svelte";
	import SkinForm from "./skin-form.svelte";

	let { data } = $props();

	const ctx = getSkinsList();

	// Looked up in the layout's data, so a deleted skin or a mistyped id lands on "not found".
	const skin = $derived(data.skins.find((s) => s._id === page.params.id));
</script>

{#if skin}
	<!-- A new skin gets a new form, so its draft starts from that skin. -->
	{#key skin._id}
		<SkinForm {skin} players={data.players} skins={data.skins} />
	{/key}
{:else}
	<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
		<EmptyState icon="search-x" title={t("dashboard.skins.gone")}>
			{#snippet action()}
				<Button variant="link" href={ctx.listHref()}>{t("dashboard.skins.back")}</Button>
			{/snippet}
		</EmptyState>
	</div>
{/if}
