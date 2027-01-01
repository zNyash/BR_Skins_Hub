<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { toast } from "svelte-sonner";
	import { goto } from "$app/navigation";
	import type { Id } from "$convex/_generated/dataModel";
	import { resolve } from "$app/paths";
	import { request } from "$lib/api";
	import { readOsk } from "$lib/osk/osk";
	import type { DashboardPlayer, DashboardSkin } from "$lib/types";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import SourcesField from "./sources-field.svelte";
	import { getSkinsList } from "../../context";
	import EmptyState from "../../components/empty-state.svelte";
	import { reloadLists } from "../../kept-lists.svelte";
	import TagChip from "../../components/tag-chip.svelte";
	import AssignPlayersDialog from "../../dialogs/assign-players-dialog.svelte";
	import DeleteDialog from "../../dialogs/delete-dialog.svelte";
	import OskDropzone from "../../components/osk-dropzone.svelte";
	import TagInput from "../../dialogs/tag-input.svelte";
	import LastEdit from "../../components/last-edit.svelte";
	import EditorFrame from "../../components/editor-frame.svelte";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import ImagesField from "./images-field.svelte";
	import { createSkinDraft } from "./skin-draft.svelte";

	let {
		skin,
		players,
		skins
	}: {
		/** Fetched fresh. The lists only fill suggestions and the dialog. */
		skin: DashboardSkin;
		players: DashboardPlayer[];
		skins: DashboardSkin[];
	} = $props();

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

	// The skin knows its own players, which the kept list may not have yet.
	const assigned = $derived(
		draft.player_ids.flatMap((id) => [...players, ...skin.players].find((p) => p._id === id) ?? [])
	);

	async function fillFromOsk(file: File) {
		try {
			const info = await readOsk(file);
			if (!draft.skin.name.trim()) draft.skin.name = info.name;
			if (!draft.skin.author.trim() && info.author) draft.skin.author = info.author;
		} catch {
			draft.osk = null;
			toast.error(t("dashboard.osk.invalid"));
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
		toast.success(t("dashboard.skins.deleted"));
		// Edits to a deleted skin have nowhere to go; dropping them lets the navigation through.
		editor.reset();
		// Leave first, so the editor doesn't flash "doesn't exist anymore" once the list reloads.
		// listHref is built with resolve() in the list layout.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(ctx.listHref());
		await reloadLists();
	}
</script>

<EditorFrame
	title={skin.name}
	subtitle={skin.author
		? t("public.skin.by", { author: skin.author })
		: t("dashboard.skins.no_author")}
	menu={[
		{ label: t("dashboard.delete_menu"), onSelect: () => (deleteOpen = true), destructive: true }
	]}
>
	{#snippet avatar()}
		<div class="h-10 w-16 overflow-hidden rounded-md bg-layer-3">
			{#if skin.preview_images[0]}
				<img src={skin.preview_images[0]} alt="" class="size-full object-cover" />
			{/if}
		</div>
	{/snippet}
	{#snippet actions()}
		<a
			href={resolve("/(public)/skins/[skinId]", { skinId: skin._id })}
			target="_blank"
			class="shrink-0 text-accent-color hover:underline"
		>
			{t("dashboard.skins.view_skin")}
		</a>
	{/snippet}

	<div class="form-grid">
		<div class="flex flex-col gap-2">
			<label for="skin-name" class="text-label">{t("dashboard.name")}</label>
			<Input id="skin-name" class={field} bind:value={draft.skin.name} />
		</div>

		<div class="flex flex-col gap-2">
			<label for="skin-author" class="text-label">{t("dashboard.author")}</label>
			<Input id="skin-author" class={field} bind:value={draft.skin.author} />
		</div>

		<div class="full flex flex-col gap-2">
			<label for="skin-url" class="text-label">{t("dashboard.skins.download")}</label>
			<SourcesField id="skin-url" bind:sources={draft.skin.sources} />
			<OskDropzone
				bind:file={draft.osk}
				bind:optimize={editor.optimizeOsk}
				status={editor.oskStatus}
				label={t("dashboard.osk.replace")}
				onpick={fillFromOsk}
			/>
			{#if draft.osk}
				<p class="text-caption text-text-muted">
					{t("dashboard.skins.replace_note")}
				</p>
			{/if}
		</div>

		<div class="full flex flex-col gap-2">
			<label for="skin-extras" class="text-label">
				{t("dashboard.skins.extras")}
				<span class="text-caption text-text-muted">{t("dashboard.skins.extras_hint")}</span>
			</label>
			<Input
				id="skin-extras"
				type="url"
				class={field}
				aria-invalid={draft.skin.extras.trim() !== "" && !URL.canParse(draft.skin.extras.trim())}
				bind:value={draft.skin.extras}
			/>
		</div>

		<div class="full">
			<TagInput id="skin-tags" bind:tags={draft.skin.tags} suggestions={tagSuggestions} />
		</div>

		<div class="full">
			<ImagesField bind:images={draft.images} skinName={draft.skin.name} />
		</div>

		<section class="full flex flex-col gap-4" aria-label={t("dashboard.skins.used_by")}>
			<div class="flex items-center justify-between gap-3">
				<span class="text-label"
					>{t("dashboard.skins.used_by_count", { count: assigned.length })}</span
				>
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
					title={t("dashboard.skins.nobody")}
					text={t("dashboard.skins.nobody_text")}
				>
					{#snippet action()}
						<div class="flex flex-wrap justify-center gap-3">
							<Button
								variant="secondary"
								class="bg-layer-3 hover:bg-layer-4"
								onclick={() => (assignOpen = true)}
							>
								<Icon name="user-plus" />
								{t("dashboard.skins.assign")}
							</Button>
							<Button
								variant="ghost"
								class="text-error hover:bg-layer-3 hover:text-error"
								onclick={() => (deleteOpen = true)}
							>
								<Icon name="trash" />
								{t("dashboard.delete")}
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
								removeLabel={t("dashboard.skins.unassign", { name: player.name })}
							>
								{player.name}
							</TagChip>
						</li>
					{/each}
				</ul>
			{/if}
		</section>

		<div class="full"><LastEdit id={skin._id} updatedAt={skin.updated_at} /></div>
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
