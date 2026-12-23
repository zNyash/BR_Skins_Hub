<script lang="ts">
	import { page } from "$app/state";
	import BioContent from "$comp/bio-content.svelte";
	import { t } from "$lib/i18n/t.svelte";
	import { DESCRIPTION_MAX } from "$lib/limits";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { Card } from "@brskins/ui/card";
	import { hasDescription } from "../profile-tabs";
	import { sendProfile } from "../save-profile";

	let {
		player,
		editable
	}: { player: PlayerWithSkins; /** The owner with the Edit toggle on. */ editable: boolean } =
		$props();

	const description = createDraft<string>({
		loaded: () => player.description ?? "",
		isChanged: (draft, base) => draft !== base,
		problem: (draft) => (draft.length > DESCRIPTION_MAX ? t("profile.description.too_long") : null),
		send: (draft) => sendProfile({ description: draft })
	});

	registerEditor({
		isDirty: () => editable && description.isDirty(),
		reset: description.reset,
		save: description.save
	});
</script>

<div role="tabpanel">
	{#if editable}
		<!-- CodeMirror loads only for the owner in Edit mode. -->
		{#await import("./bio-editor.svelte")}
			<div class="h-[23rem] rounded-md bg-layer-1"></div>
		{:then { default: BioEditor }}
			<BioEditor
				bind:value={description.draft}
				max={DESCRIPTION_MAX}
				label={t("profile.description.label")}
			/>
		{/await}
	{:else if hasDescription(player.description)}
		<Card class="max-w-3xl">
			{#if page.data.about_html}<BioContent html={page.data.about_html} />{/if}
		</Card>
	{/if}
</div>
