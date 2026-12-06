<script lang="ts">
	import { toast } from "svelte-sonner";
	import { DESCRIPTION_MAX } from "$lib/limits";
	import type { PlayerWithSkins } from "$lib/types";
	import { Card } from "@brskins/ui/card";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { hasDescription } from "../profile-tabs";
	import { errorMessage, saveProfile } from "../save-profile";
	import { guardUnsaved } from "../unsaved-guard.svelte";

	let {
		player,
		editable
	}: { player: PlayerWithSkins; /** The owner with the Edit toggle on. */ editable: boolean } =
		$props();

	let editing = $state(false);
	let draft = $state("");
	let saving = $state(false);

	guardUnsaved(
		() => editing && draft !== (player.description ?? ""),
		() => (editing = false)
	);

	function startEditing() {
		draft = player.description ?? "";
		editing = true;
	}

	async function save() {
		saving = true;
		try {
			await saveProfile(player.osu_id, { description: draft });
			editing = false;
		} catch (err) {
			toast.error(errorMessage(err, "Couldn't save your description"));
		} finally {
			saving = false;
		}
	}

	// Switching the Edit toggle off closes the editor (after asking, if it had unsaved text).
	$effect(() => {
		if (!editable) editing = false;
	});
</script>

<div role="tabpanel">
	{#if editable && editing}
		<div class="flex flex-col gap-3">
			<div class="flex items-center gap-2">
				<span
					class="text-caption tabular-nums {draft.length > DESCRIPTION_MAX
						? 'text-error'
						: 'text-text-muted'}"
				>
					{draft.length.toLocaleString("en-US")}/{DESCRIPTION_MAX.toLocaleString("en-US")}
				</span>
				<Button variant="secondary" class="ml-auto" onclick={() => (editing = false)}>Cancel</Button
				>
				<Button disabled={saving} onclick={save}>
					{#if saving}<Icon name="loader-circle" class="animate-spin" />{/if}
					Save
				</Button>
			</div>
			<Textarea aria-label="Description" rows={14} class="font-mono" bind:value={draft} />
		</div>
	{:else}
		{#snippet editButton()}
			<Button variant="secondary" onclick={startEditing}>
				<Icon name="pencil" />
				Edit
			</Button>
		{/snippet}
		<Card
			class="max-w-3xl"
			trailing={editable && hasDescription(player.description) ? editButton : undefined}
		>
			{#if hasDescription(player.description)}
				<p class="text-body whitespace-pre-wrap">{player.description}</p>
			{:else if editable}
				<button
					type="button"
					class="w-fit text-body text-text-muted hover:text-text"
					onclick={startEditing}
				>
					Add a description
				</button>
			{/if}
		</Card>
	{/if}
</div>
