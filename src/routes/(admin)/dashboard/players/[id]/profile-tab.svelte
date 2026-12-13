<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { BADGE_IDS } from "$convex/validators";
	import { BADGES, MAX_TIER, withBadge, withTier } from "$lib/badges";
	import PlayerBadge from "$comp/player-badge.svelte";
	import { DESCRIPTION_MAX } from "$lib/limits";
	import { Switch } from "@brskins/ui/primitives/switch";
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
		<HuePicker
			hueLabel={t("common.hue")}
			hueValueLabel={t("common.hue_value")}
			value={draft.player.hue ?? 0}
			onPick={setHue}
			onSlide={setHue}
		/>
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

	<!-- Badges for what the player did for the site; a tier grades one (Supporter III). -->
	<fieldset class="full flex flex-col gap-2">
		<legend class="mb-2 text-label">Badges</legend>
		{#each BADGE_IDS as id (id)}
			{@const given = draft.player.badges.find((b) => b.id === id)}
			<div class="flex min-h-11 items-center gap-3 rounded-md bg-layer-2 px-3 py-2">
				<Switch
					aria-label="Give {t(BADGES[id].labelKey)}"
					checked={Boolean(given)}
					onCheckedChange={(on) => (draft.player.badges = withBadge(draft.player.badges, id, on))}
				/>
				<div class="flex min-w-0 flex-1 flex-col">
					{#if given}
						<span class="w-fit"><PlayerBadge badge={given} /></span>
					{:else}
						<span class="text-body text-text-muted">{t(BADGES[id].labelKey)}</span>
					{/if}
				</div>
				{#if given}
					<label class="flex items-center gap-2 text-caption text-text-muted">
						Tier
						<Input
							type="number"
							min={1}
							max={MAX_TIER}
							step={1}
							placeholder="1"
							class="h-8 w-16 bg-layer-3"
							value={given.tier ?? ""}
							oninput={(e) =>
								(draft.player.badges = withTier(
									draft.player.badges,
									id,
									e.currentTarget.valueAsNumber || null
								))}
						/>
					</label>
				{/if}
			</div>
		{/each}
	</fieldset>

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
