<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import ListPane from "../components/list-pane.svelte";
	import RequestRow from "./request-row.svelte";

	let { data, children } = $props();
</script>

<ListPane
	hasItem={page.params.id !== undefined}
	onClose={() => goto(resolve("/dashboard/requests"))}
>
	{#snippet list()}
		<h1 class="shrink-0 text-page-title">{t("dashboard.section.requests")}</h1>
		<ul class="scroll-list flex min-h-0 flex-1 flex-col gap-2">
			{#each data.requests as request (request._id)}
				<li>
					<RequestRow
						{request}
						href={resolve(`/dashboard/requests/${request._id}`)}
						current={request._id === page.params.id}
					/>
				</li>
			{:else}
				<li>
					<p class="p-4 text-center text-body text-text-muted">{t("dashboard.requests.empty")}</p>
				</li>
			{/each}
		</ul>
	{/snippet}
	{#snippet editor()}
		{@render children()}
	{/snippet}
</ListPane>
