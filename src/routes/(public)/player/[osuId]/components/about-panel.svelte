<script lang="ts">
	import { untrack } from "svelte";
	import { DESCRIPTION_MAX } from "$lib/limits";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { Card } from "@brskins/ui/card";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { hasDescription } from "../profile-tabs";
	import { sendProfile } from "../save-profile";

	let {
		player,
		editable
	}: { player: PlayerWithSkins; /** The owner with the Edit toggle on. */ editable: boolean } =
		$props();

	const saved = $derived(player.description ?? "");
	// svelte-ignore state_referenced_locally
	let draft = $state(saved);

	// A reload that brings new saved text (after a save) replaces the draft; other reloads don't.
	$effect(() => {
		const next = saved;
		untrack(() => (draft = next));
	});

	registerEditor({
		isDirty: () => editable && draft !== saved,
		reset: () => (draft = saved),
		save: async () => {
			if (draft.length > DESCRIPTION_MAX) throw new Error("Your description is too long");
			await sendProfile({ description: draft });
		}
	});
</script>

<div role="tabpanel">
	{#if editable}
		<div class="flex flex-col gap-3">
			<span
				class="text-caption tabular-nums {draft.length > DESCRIPTION_MAX
					? 'text-error'
					: 'text-text-muted'}"
			>
				{draft.length.toLocaleString("en-US")}/{DESCRIPTION_MAX.toLocaleString("en-US")}
			</span>
			<Textarea aria-label="Description" rows={14} class="font-mono" bind:value={draft} />
		</div>
	{:else if hasDescription(player.description)}
		<Card class="max-w-3xl">
			<p class="text-body whitespace-pre-wrap">{player.description}</p>
		</Card>
	{/if}
</div>
