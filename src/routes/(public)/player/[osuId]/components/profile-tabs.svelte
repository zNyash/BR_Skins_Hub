<script lang="ts">
	import { flip } from "svelte/animate";
	import { toast } from "svelte-sonner";
	import { page } from "$app/state";
	import { invalidate } from "$app/navigation";
	import { useShowMore } from "$lib/hooks/show-more.svelte";
	import { PLAYER_SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/hooks/url-query.svelte";
	import { SORTABLE_GHOST_CLASS, moveVisible, sortable } from "$lib/actions/sortable";
	import { request } from "$lib/api";
	import { cn } from "@brskins/ui/utils";
	import { hasSetup, type CardId } from "$lib/setup/setup";
	import type { PlayerWithSkins } from "$lib/types";
	import { Icon } from "@brskins/ui/icon";
	import * as Tabs from "@brskins/ui/primitives/tabs";
	import { Toggle } from "@brskins/ui/primitives/toggle";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { rememberEditMode } from "../edit-mode";
	import {
		hasDescription,
		pickTab,
		resolveTabs,
		visibleTabs,
		withSettings,
		type ProfileTab,
		type TabId
	} from "../profile-tabs";
	import AboutPanel from "./about-panel.svelte";
	import ProfileSkinCard from "./profile-skin-card.svelte";
	import { openTab } from "../open-tab";
	import { canDragSkins } from "../skin-drag";
	import { saveProfile } from "../save-profile";
	import SettingsTab from "./settings-tab.svelte";
	import SetupDialog from "./setup-dialog.svelte";
	import SetupPanel from "./setup-panel.svelte";
	import { discardUnsaved } from "../unsaved-guard.svelte";

	const LABELS: Record<ProfileTab, string> = { skins: "Skins", about: "About", setup: "Setup" };

	let {
		player,
		isOwner,
		canEdit,
		editing = $bindable(false)
	}: {
		player: PlayerWithSkins;
		isOwner: boolean;
		canEdit: boolean;
		editing?: boolean;
	} = $props();

	// A local copy so dragging can reorder the bar right away; it resets to the saved order whenever
	// that changes (after a save or a reload).
	let order = $derived(resolveTabs(player.tab_order));

	let editingCard = $state<CardId | null>(null);

	// Skins the player hid only show up (dimmed, in their place) after "Show all skins".
	// Filtering before the list query keeps search from finding them while they're hidden.
	let showHidden = $state(false);
	// A local copy of the player's order (hidden skins too), so a drag shows right away; it resets
	// to the saved order whenever that changes.
	let skinOrder = $derived(player.skins);
	// Only the Skins tab reads `?q=`; it stays in the URL when switching tabs.
	const q = useUrlQuery();
	const skins = useListQuery(
		() => (showHidden ? skinOrder : skinOrder.filter((s) => !s.hidden)),
		PLAYER_SKIN_LIST,
		q
	);

	const shownSkins = useShowMore(
		() => skins.results,
		() => [q.value, showHidden]
	);

	const ownerEditing = $derived(isOwner && editing);
	const editorEditing = $derived(canEdit && editing);
	// While editing, editors (owner or admin) always see Setup, so they can fill it in.
	const visible = $derived(
		visibleTabs(
			order,
			{
				skins: true,
				about: hasDescription(player.description),
				setup: editorEditing || hasSetup(player.setup)
			},
			ownerEditing
		)
	);

	const active = $derived(
		pickTab(page.url.searchParams.get("tab"), withSettings(visible, isOwner))
	);
	const hiddenCount = $derived(player.skins.filter((s) => s.hidden).length);

	const customOrder = $derived(canDragSkins(skins.parsed));
	const dragEnabled = $derived(ownerEditing && customOrder);

	async function setEditing(on: boolean) {
		if (!on && !(await discardUnsaved())) return;
		editing = on;
		rememberEditMode(on);
	}

	// The bar shows only the visible tabs, but the stored order has all of them.
	function moveTab(from: number, to: number) {
		order = moveVisible(order, visible, from, to);
	}

	function reorder(next: ProfileTab[]) {
		order = next;
		saveOrder();
	}

	async function saveOrder() {
		try {
			// Reloading keeps `player.tab_order` current, so a later failed save reverts to what's stored.
			await saveProfile(player.osu_id, { tab_order: order });
		} catch (err) {
			order = resolveTabs(player.tab_order);
			toast.error(err instanceof Error ? err.message : "Couldn't save the tab order");
		}
	}

	function moveSkin(from: number, to: number) {
		// Hidden skins keep their slots while the shown ones move around them.
		skinOrder = moveVisible(skinOrder, skins.results, from, to).map((s, order) => ({
			...s,
			order
		}));
	}

	async function saveSkinOrder() {
		try {
			await request("/api/me/skins", {
				method: "PATCH",
				body: { skin_ids: skinOrder.map((s) => s._id) }
			});
			await invalidate(`app:player:${player.osu_id}`);
		} catch (err) {
			skinOrder = player.skins;
			toast.error(err instanceof Error ? err.message : "Couldn't save the skin order");
		}
	}
</script>

<section aria-label="Profile content" class="flex min-w-0 flex-[999_1_560px] flex-col gap-4 pt-4">
	<!-- The URL is the only source of truth: a click asks openTab to change ?tab=, and the bar
	     follows `active`, so a cancelled navigation (unsaved changes) leaves it where it was.
	     The search goes along, as typed, even if it hasn't reached the address bar yet. -->
	<!-- One tab and nothing to edit: a bar with a single tab says nothing, so it goes. -->
	{#if visible.length > 1 || canEdit}
		<Tabs.Root
			bind:value={() => active, (tab) => openTab(tab as TabId, q.value)}
			activationMode="manual"
		>
			<Tabs.List
				variant="line"
				aria-label="Profile sections"
				class="w-full justify-start border-b border-layer-2"
			>
				<div
					class="flex flex-wrap gap-4"
					use:sortable={{ onMove: moveTab, onDrop: saveOrder, disabled: !ownerEditing }}
				>
					{#each visible as tab (tab)}
						<div data-sortable-item animate:flip={{ duration: 150 }} class={SORTABLE_GHOST_CLASS}>
							<Tabs.Trigger
								value={tab}
								data-sortable-handle={ownerEditing || undefined}
								title={ownerEditing ? "Drag to reorder" : undefined}
								class={cn(ownerEditing && "cursor-grab touch-manipulation")}
							>
								{LABELS[tab]}
								{#if tab === "skins"}
									<span class="text-body text-text-muted">{player.skins.length - hiddenCount}</span>
								{/if}
							</Tabs.Trigger>
						</div>
					{/each}
				</div>
				{#if canEdit}
					<div class="ml-auto flex items-center gap-2">
						<!-- A toggle, not a tab: it never changes the open tab, only shows the edit controls. -->
						<Toggle
							pressed={editing}
							onPressedChange={setEditing}
							title="Show the edit controls on this page"
							class="h-11 gap-2 px-3 text-body-strong text-text-muted hover:bg-layer-1 hover:text-text aria-pressed:bg-accent-color/15 aria-pressed:text-accent-color min-[900px]:h-8"
						>
							<Icon name="pencil" />
							{editing ? "Editing" : "Edit"}
							{#if editing}<span class="size-2 rounded-full bg-accent-color"></span>{/if}
						</Toggle>
						{#if isOwner}
							<Tabs.Trigger value="settings" title="Only you can see this tab" class="flex-none">
								<Icon name="settings" />
								Settings
							</Tabs.Trigger>
						{/if}
					</div>
				{/if}
			</Tabs.List>
		</Tabs.Root>
	{/if}

	{#if active === "skins"}
		<div role="tabpanel" class="flex flex-col gap-4">
			<SearchToolbar
				list={skins}
				placeholder="Search skins"
				total={showHidden ? player.skins.length : player.skins.length - hiddenCount}
			>
				{#snippet countAction()}
					{#if ownerEditing && !customOrder}
						<span class="text-caption text-text-muted">
							Sort by Custom, first to last, with no search to drag skins
						</span>
					{/if}
					{#if hiddenCount > 0}
						<button
							type="button"
							class="w-fit text-caption text-text-muted transition-colors duration-fast hover:text-text"
							aria-pressed={showHidden}
							onclick={() => (showHidden = !showHidden)}
						>
							<!-- No eye icon: hiding only tidies the list, it isn't private. -->
							{showHidden ? "Show fewer skins" : `Show all skins (${hiddenCount} more)`}
						</button>
					{/if}
				{/snippet}
			</SearchToolbar>
			{#if skins.results.length === 0 && q.value.trim()}
				<SearchEmpty noun="skins" query={q.value} onclear={() => (q.value = "")} />
			{/if}
			<div
				class="common-grid"
				use:sortable={{ onMove: moveSkin, onDrop: saveSkinOrder, disabled: !dragEnabled }}
			>
				{#each shownSkins.shown as skin (skin._id)}
					<div
						data-sortable-item
						animate:flip={{ duration: 150 }}
						class={cn("relative", SORTABLE_GHOST_CLASS)}
					>
						<ProfileSkinCard {skin} {player} editable={editorEditing} />
						{#if dragEnabled}
							<!-- The card is mostly links, which never start a drag, so it gets a handle. -->
							<button
								type="button"
								data-sortable-handle
								aria-label="Drag {skin.name} to reorder"
								title="Drag to reorder"
								class="absolute top-2 right-12 z-20 flex size-8 cursor-grab touch-none items-center justify-center rounded-md bg-layer-2 text-text shadow-float"
							>
								<Icon name="grip-vertical" />
							</button>
						{/if}
					</div>
				{/each}
			</div>
			{#if shownSkins.remaining > 0}
				<Button variant="secondary" class="self-center" onclick={shownSkins.more}>
					Load more <span class="text-text-muted tabular-nums">({shownSkins.remaining} left)</span>
				</Button>
			{/if}
		</div>
	{:else if active === "about"}
		<AboutPanel {player} editable={ownerEditing} />
	{:else if active === "setup"}
		<SetupPanel {player} canEdit={editorEditing} onEdit={(card) => (editingCard = card)} />
		<SetupDialog {player} card={editingCard} onClose={() => (editingCard = null)} />
	{:else if active === "settings"}
		<SettingsTab {player} {order} {visible} onReorder={reorder} />
	{/if}
</section>
