<script lang="ts">
	import { siteDefaultPlayerTheme } from "$lib/theme/default-theme";
	import ThemePanel, { type PanelState } from "../theme-panel.svelte";

	let { onchange }: { onchange: (next: PanelState) => void } = $props();

	// Reactive, like the editors' drafts.
	let value = $state<PanelState>({ theme: siteDefaultPlayerTheme(), hue: 250, chroma: 1 });
</script>

<ThemePanel
	{value}
	onchange={(next) => {
		value = next;
		onchange($state.snapshot(next) as PanelState);
	}}
	onsettle={() => {}}
	onundo={() => {}}
	onredo={() => {}}
>
	{#snippet actions()}{/snippet}
</ThemePanel>
