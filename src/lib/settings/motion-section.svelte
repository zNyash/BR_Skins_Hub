<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { MOTION_CHOICES, motionChoice } from "$lib/motion-choice.svelte";
	import Segmented from "$comp/theme/segmented.svelte";
	import { SettingsGroup, SettingsRow } from "@brskins/ui/settings";

	const options = $derived(
		MOTION_CHOICES.map((value) => ({ value, label: t(`public.motion.${value}`) }))
	);
</script>

<!-- Not one of the drafts: it's about this browser, not the player's page, so it needs no Save. -->
<SettingsGroup title={t("profile.settings.motion.title")}>
	<!-- Three labels don't fit beside the text on phones, so they go under it. -->
	<SettingsRow
		label={t("public.motion.label")}
		description={t("profile.settings.motion.text")}
		class="max-[900px]:flex-col max-[900px]:items-stretch"
	>
		<Segmented
			label={t("public.motion.label")}
			value={motionChoice.value}
			{options}
			onchange={(next) => (motionChoice.value = next)}
			class="bg-layer-1 min-[900px]:w-72"
		/>
	</SettingsRow>
</SettingsGroup>
