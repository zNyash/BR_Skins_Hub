<script lang="ts">
	import { page } from "$app/state";
	import BioContent from "$comp/bio-content.svelte";
	import { formatBio } from "$lib/bio/format";
	import { t } from "$lib/i18n/t.svelte";
	import { DESCRIPTION_MAX } from "$lib/limits";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor, useGuard } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { Card } from "@brskins/ui/card";
	import { hasDescription } from "../profile-tabs";
	import { sendProfile } from "../save-profile";

	let {
		player,
		editable,
		onLeave
	}: {
		player: PlayerWithSkins;
		/** The owner with the Edit toggle on. */
		editable: boolean;
		/** Turns Edit mode off. */
		onLeave?: () => void;
	} = $props();

	const guard = useGuard();

	const description = createDraft<string>({
		loaded: () => player.description ?? "",
		isChanged: (draft, base) => draft !== base,
		problem: (draft) => (draft.length > DESCRIPTION_MAX ? t("profile.description.too_long") : null),
		// Saved tidy, unless tidying would push it over the limit.
		send: (draft) => {
			const tidy = formatBio(draft);
			return sendProfile({ description: tidy.length <= DESCRIPTION_MAX ? tidy : draft });
		}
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
				onSave={() => (guard.dirty ? guard.save() : onLeave?.())}
				onDiscard={() => {
					guard.reset();
					onLeave?.();
				}}
			/>
		{/await}
	{:else if hasDescription(player.description)}
		<Card class="max-w-3xl">
			{#if page.data.about_html}<BioContent html={page.data.about_html} />{/if}
		</Card>
	{/if}
</div>
