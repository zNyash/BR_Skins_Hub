<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import LinksEditor from "$comp/links-editor.svelte";
	import { SettingsGroup } from "@brskins/ui/settings";
	import type { LinksDraft } from "./drafts.svelte";

	let { links }: { links: LinksDraft } = $props();
</script>

<SettingsGroup
	title={t("profile.settings.links.title")}
	description={t("profile.settings.links.text")}
>
	<div class="flex flex-col gap-2 p-4">
		<LinksEditor layer={3} bind:links={links.draft} />
	</div>
</SettingsGroup>
