<script lang="ts">
	import { toast } from "svelte-sonner";
	import { huePreview } from "$lib/hue-preview.svelte";
	import type { PlayerWithSkins } from "$lib/types";
	import HuePicker from "$comp/hue-picker.svelte";
	import Card from "$comp/card.svelte";
	import { errorMessage, saveProfile } from "../save-profile";

	// The slider fires `change` on every arrow-key step, so its save waits until the value has
	// settled. The preview (set on `input`) still follows every step.
	const SLIDER_SAVE_DELAY_MS = 500;

	let { player }: { player: PlayerWithSkins } = $props();

	let saveTimer: ReturnType<typeof setTimeout> | undefined;

	// What the controls show: the color being tried, else the saved one.
	const shown = $derived(huePreview.value ?? player.hue ?? 0);

	async function save(hue: number) {
		huePreview.value = hue;
		try {
			await saveProfile(player.osu_id, { hue });
		} catch (err) {
			toast.error(errorMessage(err, "Couldn't save your color"));
		} finally {
			// After the reload the saved color comes from the player data; on failure it snaps back.
			huePreview.value = null;
		}
	}

	function saveSoon(hue: number) {
		clearTimeout(saveTimer);
		huePreview.value = hue;
		saveTimer = setTimeout(() => save(hue), SLIDER_SAVE_DELAY_MS);
	}
</script>

<Card title="Colors" level={2}>
	<HuePicker
		value={shown}
		onPreview={(hue) => (huePreview.value = hue)}
		onPick={save}
		onSlide={saveSoon}
	/>
	<p class="text-caption text-text-muted">
		Saved as soon as you pick one. Visitors see your page in this color.
	</p>
</Card>
