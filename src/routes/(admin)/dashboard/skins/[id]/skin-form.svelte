<script lang="ts">
	import { toast } from "svelte-sonner";
	import { goto, invalidate } from "$app/navigation";
	import type { Doc, Id } from "$convex/_generated/dataModel";
	import { request } from "$lib/api";
	import { readOsk } from "$lib/osk/osk";
	import type { SkinWithPlayers } from "$lib/types";
	import Icon from "$comp/icon.svelte";
	import Button from "$comp/ui/button/button.svelte";
	import { Input } from "$comp/ui/input";
	import { getSkinsList } from "../../context";
	import EmptyState from "../../components/empty-state.svelte";
	import TagChip from "../../components/tag-chip.svelte";
	import AssignPlayersDialog from "../../dialogs/assign-players-dialog.svelte";
	import DeleteDialog from "../../dialogs/delete-dialog.svelte";
	import OskDropzone from "../../components/osk-dropzone.svelte";
	import TagInput from "../../dialogs/tag-input.svelte";
	import EditorFrame from "../../components/editor-frame.svelte";
	import { registerEditor } from "../../unsaved.svelte";
	import ImagesField from "./images-field.svelte";
	import { createSkinDraft } from "./skin-draft.svelte";

	/** The editor for one existing skin: frame, one scrolling form, and the draft it edits. */
	let {
		skin,
		players,
		skins
	}: { skin: SkinWithPlayers; players: Doc<"players">[]; skins: SkinWithPlayers[] } = $props();

	const ctx = getSkinsList();

	const editor = createSkinDraft(() => skin);

	registerEditor(editor);

	let deleteOpen = $state(false);
	let assignOpen = $state(false);

	const field = "h-11 bg-layer-2 min-[900px]:h-9";

	const draft = $derived(editor.draft);

	const tagSuggestions = $derived(
		[...new Set([...players, ...skins].flatMap((doc) => doc.tags ?? []))].sort()
	);

	// In the draft's order, so newly assigned players show up at the end.
	const assigned = $derived(
		draft.player_ids.flatMap((id) => players.find((p) => p._id === id) ?? [])
	);

	// A pending .osk replaces the link on save, so the current one doesn't need to be valid.
	const urlValid = $derived(draft.osk !== null || URL.canParse(draft.skin.download_url.trim()));

	/** Fills name and author from the dropped .osk, but only where they're empty. */
	async function fillFromOsk(file: File) {
		try {
			const info = await readOsk(file);
			if (!draft.skin.name.trim()) draft.skin.name = info.name;
			if (!draft.skin.author.trim() && info.author) draft.skin.author = info.author;
		} catch (e) {
			draft.osk = null;
			toast.error((e as Error).message);
		}
	}

	function addPlayers(ids: Id<"players">[]) {
		for (const id of ids) if (!draft.player_ids.includes(id)) draft.player_ids.push(id);
	}

	function removePlayer(id: Id<"players">) {
		draft.player_ids = draft.player_ids.filter((p) => p !== id);
	}

	async function remove() {
		// Rejections are shown by the dialog, which then stays open.
		await request(`/api/skins/${skin._id}`, { method: "DELETE" });
		toast.success("Skin deleted");
		// Edits to a deleted skin have nowhere to go; dropping them lets the navigation through.
		editor.reset();
		// Leave first, so the editor doesn't flash "doesn't exist anymore" once the list reloads.
		// listHref is built with resolve() in the list layout.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(ctx.listHref());
		await Promise.all([invalidate("app:skins"), invalidate("app:players")]);
	}
</script>

<EditorFrame
	title={skin.name}
	subtitle={skin.author ? `by ${skin.author}` : "No author"}
	menu={[{ label: "Delete…", onSelect: () => (deleteOpen = true), destructive: true }]}
>
	{#snippet avatar()}
		<div class="h-10 w-16 overflow-hidden rounded-md bg-layer-3">
			{#if skin.preview_images[0]}
				<img src={skin.preview_images[0]} alt="" class="size-full object-cover" />
			{/if}
		</div>
	{/snippet}

	<div class="form-grid">
		<div class="flex flex-col gap-2">
			<label for="skin-name" class="text-label">Name</label>
			<Input id="skin-name" class={field} bind:value={draft.skin.name} />
		</div>

		<div class="flex flex-col gap-2">
			<label for="skin-author" class="text-label">Author</label>
			<Input id="skin-author" class={field} bind:value={draft.skin.author} />
		</div>

		<div class="full flex flex-col gap-2">
			<label for="skin-url" class="text-label">Download link</label>
			<Input
				id="skin-url"
				type="url"
				class={field}
				aria-invalid={!urlValid}
				bind:value={draft.skin.download_url}
			/>
			{#if !urlValid}
				<p class="text-caption text-error">Enter a valid URL.</p>
			{/if}
			<OskDropzone
				bind:file={draft.osk}
				bind:optimize={editor.optimizeOsk}
				status={editor.oskStatus}
				label="Drop a .osk to replace the file, or click to choose it"
				onpick={fillFromOsk}
			/>
			{#if draft.osk}
				<p class="text-caption text-text-muted">
					Uploaded to Google Drive on save; the link above is replaced.
				</p>
			{/if}
		</div>

		<div class="full">
			<TagInput id="skin-tags" bind:tags={draft.skin.tags} suggestions={tagSuggestions} />
		</div>

		<div class="full">
			<ImagesField bind:images={draft.images} skinName={draft.skin.name} />
		</div>

		<section class="full flex flex-col gap-4" aria-label="Used by">
			<div class="flex items-center justify-between gap-3">
				<span class="text-label">Used by · {assigned.length}</span>
				<!-- Always mounted here (never moved), so it can't unmount while open. -->
				<AssignPlayersDialog
					bind:open={assignOpen}
					allPlayers={players}
					assignedIds={draft.player_ids}
					skinName={draft.skin.name}
					onAssign={addPlayers}
				/>
			</div>

			{#if assigned.length === 0}
				<EmptyState
					icon="users"
					title="Nobody uses this skin"
					text="Assign it to a player, or delete it to free up space."
				>
					{#snippet action()}
						<div class="flex flex-wrap justify-center gap-3">
							<Button
								variant="secondary"
								class="bg-layer-3 hover:bg-layer-4"
								onclick={() => (assignOpen = true)}
							>
								<Icon name="user-plus" />
								Assign
							</Button>
							<Button
								variant="ghost"
								class="text-error hover:bg-layer-3 hover:text-error"
								onclick={() => (deleteOpen = true)}
							>
								<Icon name="trash" />
								Delete
							</Button>
						</div>
					{/snippet}
				</EmptyState>
			{:else}
				<!-- The x buttons are 44px tall inside 28px chips on phones: the row gap keeps them apart. -->
				<ul class="flex flex-wrap gap-x-2 gap-y-4 min-[900px]:gap-y-2">
					{#each assigned as player (player._id)}
						<li>
							<TagChip
								onremove={() => removePlayer(player._id)}
								removeLabel="Unassign {player.name}"
							>
								{player.name}
							</TagChip>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>
</EditorFrame>

<DeleteDialog bind:open={deleteOpen} name={skin.name} kind="skin" onConfirm={remove} />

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
