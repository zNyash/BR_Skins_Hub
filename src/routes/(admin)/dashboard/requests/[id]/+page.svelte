<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { goto, invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { Button } from "@brskins/ui/primitives/button";
	import { reloadLists } from "../../kept-lists.svelte";
	import ReviewForm from "./review-form.svelte";
	import EmptyPanel from "../../components/empty-panel.svelte";

	let { data } = $props();

	// A request handled or cancelled meanwhile is gone from the list: "not waiting anymore".
	const request = $derived(data.requests.find((r) => r._id === page.params.id));

	// Opens the next pending request first, so the screen doesn't flash "gone" while the list reloads.
	async function done(handledId: string, skinsChanged: boolean) {
		const next = data.requests.find((r) => r._id !== handledId);
		await goto(next ? resolve(`/dashboard/requests/${next._id}`) : resolve("/dashboard/requests"));
		await Promise.all([invalidate("app:requests"), skinsChanged ? reloadLists() : undefined]);
	}
</script>

{#if request}
	{#key request._id}
		<ReviewForm {request} skins={data.lists.skins} {done} />
	{/key}
{:else}
	<EmptyPanel icon="search-x" title={t("dashboard.requests.gone")}>
		{#snippet action()}
			<Button variant="link" href={resolve("/dashboard/requests")}>
				{t("dashboard.requests.back")}
			</Button>
		{/snippet}
	</EmptyPanel>
{/if}
