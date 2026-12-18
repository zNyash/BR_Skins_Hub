<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { lookPreview } from "$lib/look-preview.svelte";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Card } from "@brskins/ui/card";
	import { sendProfile } from "../save-profile";

	let { player }: { player: PlayerWithSkins } = $props();

	// No saved color is not hue 0 (the site default shows), so picking red still counts as a change.
	const saved = $derived(player.hue ?? null);
	const shown = $derived(lookPreview.value?.hue ?? saved ?? 0);
	const previewedHue = () => lookPreview.value?.hue ?? null;

	// The picked color recolors the site at once (the root layout shows lookPreview); it's only sent
	// from the unsaved bar.
	registerEditor({
		isDirty: () => lookPreview.value !== null && previewedHue() !== saved,
		reset: () => (lookPreview.value = null),
		save: async () => {
			await sendProfile({ hue: previewedHue() });
		}
	});

	// Once the saved color is the one being previewed (after the save's reload), drop the preview.
	$effect(() => {
		if (lookPreview.value && previewedHue() === saved) lookPreview.value = null;
	});

	const preview = (hue: number) => (lookPreview.value = { hue, chroma: 1, theme: null });
</script>

<Card title={t("profile.colors.title")} level={2}>
	<HuePicker
		hueLabel={t("common.hue")}
		hueValueLabel={t("common.hue_value")}
		value={shown}
		onPreview={preview}
		onPick={preview}
	/>
	<p class="text-caption text-text-muted">
		{t("profile.colors.hint")}
	</p>
</Card>
