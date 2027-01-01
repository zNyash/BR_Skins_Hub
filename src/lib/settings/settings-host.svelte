<script lang="ts">
	import type { Component } from "svelte";
	import { page } from "$app/state";
	import { giveUpOpening, loadSettings, settingsOpen } from "./launcher";

	let SettingsWindow = $state.raw<Component | null>(null);

	async function loadWindow() {
		try {
			SettingsWindow = (await loadSettings()).SettingsWindow;
		} catch {
			giveUpOpening();
		}
	}

	$effect(() => {
		if (settingsOpen() && !SettingsWindow) void loadWindow();
	});
</script>

{#if SettingsWindow && page.data.user}
	<!-- A new window on each page, so drafts never carry from one page to another. -->
	{#key page.url.pathname}
		<SettingsWindow />
	{/key}
{/if}
