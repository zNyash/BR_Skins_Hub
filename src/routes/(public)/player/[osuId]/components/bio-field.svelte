<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import type { PlayerWithSkins } from "$lib/types";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { BIO_MAX } from "$lib/limits";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { sendProfile } from "../save-profile";

	// The short bio's text box in Edit mode, wherever the page shows the short line.
	let { player, rows = 4 }: { player: PlayerWithSkins; rows?: number } = $props();

	const bio = createDraft<string>({
		loaded: () => player.bio ?? "",
		isChanged: (draft, base) => draft !== base,
		problem: (draft) => (draft.trim().length > BIO_MAX ? t("profile.bio.too_long") : null),
		send: (draft) => sendProfile({ bio: draft })
	});

	registerEditor({
		isDirty: () => bio.isDirty(),
		reset: bio.reset,
		save: bio.save
	});

	const length = $derived(bio.draft.trim().length);
</script>

<div class="flex flex-col gap-2">
	<Textarea
		aria-label={t("public.profile.bio")}
		aria-describedby="bio-hint"
		{rows}
		class="bg-layer-2"
		bind:value={bio.draft}
	/>
	<p id="bio-hint" class="flex justify-between gap-2 text-caption text-text-muted">
		<span>{t("profile.bio.hint")}</span>
		<span class="shrink-0 tabular-nums {length > BIO_MAX ? 'text-error' : ''}"
			>{length}/{BIO_MAX}</span
		>
	</p>
</div>
