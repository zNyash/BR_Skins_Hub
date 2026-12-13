<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { huePreview } from "$lib/hue-preview.svelte";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Card } from "@brskins/ui/card";
	import { sendProfile } from "../save-profile";

	let { player }: { player: PlayerWithSkins } = $props();

	// No saved color is not hue 0 (the site default shows), so picking red still counts as a change.
	const saved = $derived(player.hue ?? null);
	const shown = $derived(huePreview.value ?? saved ?? 0);

	// The picked color recolors the site at once (the root layout shows huePreview); it's only sent
	// from the unsaved bar.
	registerEditor({
		isDirty: () => huePreview.value !== null && huePreview.value !== saved,
		reset: () => (huePreview.value = null),
		save: async () => {
			await sendProfile({ hue: huePreview.value });
		}
	});

	// Once the saved color is the one being previewed (after the save's reload), drop the preview.
	$effect(() => {
		if (huePreview.value === saved) huePreview.value = null;
	});

	const preview = (hue: number) => (huePreview.value = hue);
</script>

<Card title="Colors" level={2}>
	<HuePicker
		hueLabel={t("common.hue")}
		hueValueLabel={t("common.hue_value")}
		value={shown}
		onPreview={preview}
		onPick={preview}
	/>
	<p class="text-caption text-text-muted">
		Visitors see your page in this color. Save it from the bar below.
	</p>
</Card>
