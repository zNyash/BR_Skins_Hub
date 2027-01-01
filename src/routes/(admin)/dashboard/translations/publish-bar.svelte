<script lang="ts">
	import { onMount } from "svelte";
	import { toast } from "svelte-sonner";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { t } from "$lib/i18n/t.svelte";
	import { publishFixes, publishStatus } from "./actions";

	let { hasFixes }: { hasFixes: boolean } = $props();

	let status = $state<"loading" | "ready" | "unavailable">("loading");
	let pullRequest = $state<string | null>(null);
	let publishing = $state(false);

	// With an open pull request there's always something to do: an empty publish closes it.
	const canPublish = $derived(status === "ready" && (hasFixes || pullRequest !== null));

	onMount(async () => {
		try {
			const { available, url } = await publishStatus();
			pullRequest = url;
			status = available ? "ready" : "unavailable";
		} catch {
			// Publishing may still work, and says so itself if it doesn't.
			status = "ready";
		}
	});

	async function publish() {
		publishing = true;
		try {
			const { url, sent, skipped } = await publishFixes();
			pullRequest = url;
			toast.success(
				sent ? t("translations.published", { count: sent }) : t("translations.publish_nothing"),
				{
					description: skipped ? t("translations.publish_skipped", { count: skipped }) : undefined
				}
			);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			publishing = false;
		}
	}
</script>

<!-- The width and the line below are reserved, so nothing moves once the status arrives. -->
<div class="flex w-full flex-col gap-2 self-start sm:w-auto">
	<Button class="min-w-52" onclick={publish} disabled={!canPublish || publishing}>
		<Icon name="git-pull-request" />
		{#if publishing}
			{t("translations.publishing")}
		{:else if pullRequest}
			{t("translations.publish_update")}
		{:else}
			{t("translations.publish")}
		{/if}
	</Button>
	<p class="min-h-5 text-center text-caption text-text-muted">
		{#if status === "unavailable"}
			{t("translations.publish_unavailable")}
		{:else if pullRequest}
			<!-- eslint-disable svelte/no-navigation-without-resolve -- a GitHub link -->
			<a
				href={pullRequest}
				target="_blank"
				rel="noopener noreferrer"
				class="text-accent-color hover:underline"
			>
				{t("translations.pull_request")}
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		{/if}
	</p>
</div>
