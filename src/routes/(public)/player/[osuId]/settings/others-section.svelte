<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { SettingsGroup, SettingsRow } from "@brskins/ui/settings";
	import { Switch } from "@brskins/ui/primitives/switch";
	import type { PrefsDraft } from "./drafts.svelte";

	let { prefs }: { prefs: PrefsDraft } = $props();

	// Replacing other players' looks needs your look on the site, so turning that off clears it.
	function setMyColor(on: boolean) {
		prefs.draft.use_my_color = on;
		if (!on) prefs.draft.replace_others = false;
	}
</script>

<SettingsGroup title={t("profile.settings.others.title")}>
	<SettingsRow
		id="pref-my-color"
		label={t("profile.prefs.my_color")}
		description={t("profile.prefs.my_color_hint")}
	>
		<Switch
			id="pref-my-color"
			aria-describedby="pref-my-color-description"
			checked={prefs.draft.use_my_color}
			onCheckedChange={setMyColor}
		/>
	</SettingsRow>
	<SettingsRow
		id="pref-replace"
		label={t("profile.prefs.replace_others")}
		description={t("profile.prefs.replace_others_hint")}
	>
		<Switch
			id="pref-replace"
			aria-describedby="pref-replace-description"
			checked={prefs.draft.replace_others}
			disabled={!prefs.draft.use_my_color}
			onCheckedChange={(on) => (prefs.draft.replace_others = on)}
		/>
	</SettingsRow>
</SettingsGroup>
