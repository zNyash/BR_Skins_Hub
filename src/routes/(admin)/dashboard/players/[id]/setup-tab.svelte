<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { page } from "$app/state";
	import type { Doc } from "$convex/_generated/dataModel";
	import { playerPath } from "$lib/paths";
	import { hasSetup, linkedDevices, type LinkedDevice } from "$lib/setup/setup";
	import SetupPreview from "./setup-preview.svelte";

	let { player }: { player: Doc<"players"> } = $props();

	const devices = $derived(linkedDevices(player.setup, page.data.lists.devices as LinkedDevice[]));

	const profileSetup = $derived(playerPath(player.osu_id) + "?tab=setup");
</script>

<div class="flex flex-col gap-4">
	{#if hasSetup(player.setup)}
		<div class="[zoom:0.85]">
			<SetupPreview setup={player.setup ?? {}} {devices} />
		</div>
	{:else}
		<p class="text-body text-text-muted">{t("dashboard.players.no_setup")}</p>
	{/if}
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- resolve() plus ?tab -->
	<a href={profileSetup} target="_blank" class="text-body text-accent-color hover:underline">
		{t("dashboard.players.edit_setup")}
	</a>
</div>
