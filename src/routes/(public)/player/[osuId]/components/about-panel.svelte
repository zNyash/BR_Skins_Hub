<script lang="ts">
	import { page } from "$app/state";
	import BioContent from "$comp/bio-content.svelte";
	import { fmtNumber, t } from "$lib/i18n/t.svelte";
	import { DESCRIPTION_MAX } from "$lib/limits";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { Card } from "@brskins/ui/card";
	import { Textarea } from "@brskins/ui/primitives/textarea";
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
		<div class="flex flex-col gap-3">
			<span
				class="text-caption tabular-nums {description.draft.length > DESCRIPTION_MAX
					? 'text-error'
					: 'text-text-muted'}"
			>
				{fmtNumber(description.draft.length)}/{fmtNumber(DESCRIPTION_MAX)}
			</span>
			<Textarea
				aria-label={t("profile.description.label")}
				rows={14}
				class="font-mono"
				bind:value={description.draft}
			/>
		</div>
	{:else if hasDescription(player.description)}
		<Card class="max-w-3xl">
			{#if page.data.about_html}<BioContent html={page.data.about_html} />{/if}
		</Card>
	{/if}
</div>
