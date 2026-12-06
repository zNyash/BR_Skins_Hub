<script lang="ts">
	import { DESCRIPTION_MAX } from "$lib/limits";
	import { HuePicker } from "@brskins/ui/hue-picker";
	import { Input } from "@brskins/ui/primitives/input";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import TagInput from "../../dialogs/tag-input.svelte";
	import type { PlayerDraft } from "./player-fields";

	const BIO_MAX = 200;

	let { draft = $bindable(), tagSuggestions }: { draft: PlayerDraft; tagSuggestions: string[] } =
		$props();

	const bioLength = $derived(draft.player.bio.trim().length);
	const descriptionLength = $derived(draft.player.description?.length ?? 0);

	const setHue = (hue: number) => (draft.player.hue = hue);

	// Usernames keep their case; only blanks and exact repeats go.
	const cleanNames = (names: string[]) => [...new Set(names.map((n) => n.trim()).filter(Boolean))];
</script>

<div class="form-grid">
	<div class="flex flex-col gap-2">
		<label for="player-name" class="text-label">Name</label>
		<Input
			id="player-name"
			class="h-11 bg-layer-2 min-[900px]:h-9"
			bind:value={draft.player.name}
		/>
	</div>

	<div class="flex flex-col gap-2">
		<label for="player-cover" class="text-label">Cover URL</label>
		<Input
			id="player-cover"
			class="h-11 bg-layer-2 min-[900px]:h-9"
			bind:value={draft.player.cover_url}
		/>
	</div>

	<div class="flex flex-col gap-2">
		<div class="flex items-end justify-between">
			<label for="player-bio" class="text-label">Bio</label>
			<span
				class="text-caption tabular-nums {bioLength > BIO_MAX ? 'text-error' : 'text-text-muted'}"
			>
				{bioLength}/{BIO_MAX}
			</span>
		</div>
		<Textarea id="player-bio" class="bg-layer-2" rows={3} bind:value={draft.player.bio} />
	</div>

	<div class="flex flex-col gap-2">
		<HuePicker value={draft.player.hue ?? 0} onPick={setHue} onSlide={setHue} />
	</div>

	<div class="full">
		<TagInput
			id="player-previous-usernames"
			label="Previous usernames"
			hint="(searchable, shown on the profile)"
			placeholder="Type a name and press Enter"
			normalize={cleanNames}
			bind:tags={draft.player.previous_usernames}
		/>
	</div>

	<div class="full">
		<TagInput id="player-tags" bind:tags={draft.player.tags} suggestions={tagSuggestions} />
	</div>

	<div class="full flex flex-col gap-2">
		<div class="flex items-end justify-between">
			<label for="player-description" class="text-label">Description (About tab)</label>
			<span
				class="text-caption tabular-nums {descriptionLength > DESCRIPTION_MAX
					? 'text-error'
					: 'text-text-muted'}"
			>
				{descriptionLength.toLocaleString("en-US")}/{DESCRIPTION_MAX.toLocaleString("en-US")}
			</span>
		</div>
		<Textarea
			id="player-description"
			class="bg-layer-2"
			rows={6}
			bind:value={draft.player.description}
		/>
	</div>
</div>

<style>
	.form-grid {
		display: grid;
		grid-template-columns: repeat(2, minmax(0, 1fr));
		gap: 16px;
	}

	.full {
		grid-column: 1 / -1;
	}

	/* Measured on the editor's content box (its column is the nearest size container). */
	@container (max-width: 560px) {
		.form-grid {
			grid-template-columns: minmax(0, 1fr);
		}
	}
</style>
