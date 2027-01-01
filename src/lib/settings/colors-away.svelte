<script lang="ts">
	import { goto } from "$app/navigation";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { playerPath } from "$lib/paths";
	import { Button } from "@brskins/ui/primitives/button";
	import { SettingsRow } from "@brskins/ui/settings";

	let { mayLeave }: { mayLeave: () => boolean } = $props();

	function editOnMyPage() {
		if (!mayLeave()) return;
		// playerPath() resolves the route already.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		goto(`${playerPath(page.data.user!.osu_id)}?settings=colors`, {
			// Takes the place of the entry that opened Settings, so Back shows the page itself.
			replaceState: page.state.settingsOpened === true
		});
	}
</script>

<div class="rounded-lg bg-layer-2">
	<SettingsRow
		label={t("profile.settings.colors.away")}
		class="max-[900px]:flex-col max-[900px]:items-stretch"
	>
		<Button class="max-[900px]:min-h-11" onclick={editOnMyPage}>
			{t("profile.settings.colors.go")}
		</Button>
	</SettingsRow>
</div>
