<script lang="ts">
	import type { Component } from "svelte";
	import { toast } from "svelte-sonner";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { currentSection } from "./current-section.svelte";
	import { closeSettings, loadSettingsWindow } from "./open-settings";
	import type { SettingsSection } from "./settings-url";

	let SettingsWindow = $state.raw<Component<{ section: SettingsSection | null }> | null>(null);

	const section = $derived(currentSection());
	const wanted = $derived(section !== null);

	async function showWindow() {
		try {
			SettingsWindow = (await loadSettingsWindow()).default;
		} catch {
			toast.error(t("profile.settings.load_failed"), { id: "settings-load" });
			if (section !== null) closeSettings();
		}
	}

	$effect(() => {
		if (wanted && !SettingsWindow) void showWindow();
	});
</script>

{#if SettingsWindow && page.data.user}
	<!-- A new window on each page, so drafts never carry from one page to another. -->
	{#key page.url.pathname}
		<SettingsWindow {section} />
	{/key}
{/if}
