<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { flip } from "svelte/animate";
	import type { Id } from "$convex/_generated/dataModel";
	import { SORTABLE_GHOST_CLASS, moveItem, sortable } from "@brskins/ui/sortable";
	import { cn } from "@brskins/ui/utils";
	import type { SkinWithPlayers } from "$lib/types";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import AssignSkinsDialog from "../../dialogs/assign-skins-dialog.svelte";
	import type { PlayerDraft } from "./player-fields";

	let { draft = $bindable(), allSkins }: { draft: PlayerDraft; allSkins: SkinWithPlayers[] } =
		$props();

	const iconButton =
		"flex size-11 shrink-0 items-center justify-center rounded-md transition-colors duration-fast min-[900px]:size-8";

	// Newly assigned skins go on top, like on the profile page.
	function addSkins(skinIds: Id<"skins">[]) {
		const assigned = new Set(draft.skins.map((s) => s.id));
		const added = allSkins.filter((skin) => skinIds.includes(skin._id) && !assigned.has(skin._id));
		draft.skins = [...added.map((skin) => ({ id: skin._id, hidden: false, skin })), ...draft.skins];
	}

	function removeSkin(skinId: Id<"skins">) {
		draft.skins = draft.skins.filter((s) => s.id !== skinId);
	}
</script>

<div class="flex flex-col gap-4">
	<div class="flex items-center justify-between gap-3">
		<p class="text-body text-text-muted">
			{draft.skins.length === 0
				? t("dashboard.players.no_skins")
				: t("dashboard.players.skins_hint")}
		</p>
		<AssignSkinsDialog
			{allSkins}
			assignedIds={draft.skins.map((s) => s.id)}
			playerName={draft.player.name}
			onAssign={addSkins}
		/>
	</div>

	<div
		class="skins-grid grid gap-4"
		use:sortable={{ onMove: (from, to) => (draft.skins = moveItem(draft.skins, from, to)) }}
	>
		{#each draft.skins as item, i (item.id)}
			<div
				data-sortable-item
				animate:flip={{ duration: 150 }}
				class={cn(
					"group flex cursor-grab touch-manipulation flex-col gap-3 rounded-md bg-layer-2 p-3 select-none",
					SORTABLE_GHOST_CLASS
				)}
			>
				<div class="relative">
					<img
						src={item.skin.preview_images[0]}
						alt=""
						draggable="false"
						class={cn(
							"aspect-video w-full rounded-md bg-layer-3 object-cover",
							item.hidden && "brightness-60 grayscale"
						)}
					/>
					<Badge variant="image" class="absolute top-2 left-2 tabular-nums">#{i + 1}</Badge>
					<button
						type="button"
						class={cn(
							iconButton,
							"absolute top-1 right-1 bg-surface/80 text-text-muted opacity-0 group-focus-within:opacity-100 group-hover:opacity-100 hover:text-text max-[899px]:opacity-100 [@media(hover:none)]:opacity-100"
						)}
						aria-label={t("dashboard.tags.remove", { tag: item.skin.name })}
						onclick={() => removeSkin(item.id)}
					>
						<Icon name="x" class="size-4" />
					</button>
				</div>
				<div class="flex items-center gap-2">
					<div class={cn("min-w-0 flex-1", item.hidden && "opacity-50")}>
						<p class="truncate text-body">{item.skin.name}</p>
						<p class="truncate text-caption text-text-muted">
							{item.hidden
								? t("dashboard.players.hidden")
								: t("public.skin.by", { author: item.skin.author ?? t("dashboard.unknown") })}
						</p>
					</div>
					<button
						type="button"
						class={cn(
							iconButton,
							"hover:bg-layer-3",
							item.hidden ? "text-accent-color" : "text-text-muted"
						)}
						aria-pressed={item.hidden}
						aria-label={item.hidden
							? t("dashboard.players.show_skin")
							: t("dashboard.players.hide_skin")}
						title={item.hidden
							? t("dashboard.players.show_skin")
							: t("dashboard.players.hide_skin")}
						onclick={() => (item.hidden = !item.hidden)}
					>
						<Icon name={item.hidden ? "eye-off" : "eye"} class="size-4" />
					</button>
				</div>
			</div>
		{/each}
	</div>
</div>

<style>
	.skins-grid {
		grid-template-columns: repeat(auto-fill, minmax(160px, 1fr));
	}
</style>
