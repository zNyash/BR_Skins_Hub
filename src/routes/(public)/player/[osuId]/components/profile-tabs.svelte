<script lang="ts">
	import { flip } from "svelte/animate";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import { useShowMore } from "$lib/hooks/show-more.svelte";
	import { PLAYER_SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { openTab, useTabs, useUrlQuery } from "$lib/page-url.svelte";
	import { SORTABLE_GHOST_CLASS, moveVisible, sortable } from "@brskins/ui/sortable";
	import { request } from "$lib/api";
	import { cn } from "@brskins/ui/utils";
	import { keepInPlace, topmostCard } from "$lib/scroll-anchor";
	import { hasSetup } from "$lib/setup/setup";
	import type { PlayerWithSkins, Skin } from "$lib/types";
	import type { Doc } from "$convex/_generated/dataModel";
	import { Icon } from "@brskins/ui/icon";
	import * as Tabs from "@brskins/ui/primitives/tabs";
	import { Toggle } from "@brskins/ui/primitives/toggle";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { rememberEditMode } from "../edit-mode";
	import { hasDescription, profileTabs, resolveTabs, type ProfileTab } from "../profile-tabs";
	import AboutPanel from "./about-panel.svelte";
	import AddSkinDialog from "./add-skin-dialog.svelte";
	import PendingRequestCard from "./pending-request-card.svelte";
	import RequestSkinDialog from "./request-skin-dialog.svelte";
	import ProfileSkinCard from "./profile-skin-card.svelte";
	import { canDragSkins } from "../skin-drag";
	import { sendProfile } from "../save-profile";
	import { openSettings } from "../settings/settings-window.svelte";
	import SetupPanel from "./setup-panel.svelte";
	import { registerEditor, useGuard } from "$lib/unsaved/context.svelte";
	import { useEntrance } from "$lib/entrance.svelte";

	const LABELS: Record<ProfileTab, TKey> = {
		skins: "public.profile.tab.skins",
		about: "public.profile.tab.about",
		setup: "public.profile.tab.setup"
	};

	let {
		player,
		isOwner,
		canEdit,
		siteSkins,
		requests = [],
		editing = $bindable(false)
	}: {
		player: PlayerWithSkins;
		isOwner: boolean;
		canEdit: boolean;
		/** The site's skins, loaded only for the player on their own page. */
		siteSkins: Skin[] | null;
		/** The player's own pending skin requests; empty for everyone else. */
		requests?: Doc<"skinRequests">[];
		editing?: boolean;
	} = $props();

	// A moved order waits for the unsaved bar. It's kept apart from the player data, so a reload
	// (something else saved) doesn't throw it away.
	// It belongs to the player it was made on: the page is reused when moving to another profile.
	let pendingTabsOf = $state<{ player: string; tabs: ProfileTab[] } | null>(null);
	const pendingTabs = $derived(pendingTabsOf?.player === player._id ? pendingTabsOf.tabs : null);
	const order = $derived(pendingTabs ?? resolveTabs(player.tab_order));

	// Skins the player hid only show up (dimmed, in their place) after "Show all skins".
	// Filtering before the list query keeps search from finding them while they're hidden.
	let showHidden = $state(false);
	// Same for the skins (hidden ones too): fresh skin data, laid out in the pending order.
	let pendingSkinsOf = $state<{ player: string; ids: string[] } | null>(null);
	const pendingSkinIds = $derived(
		pendingSkinsOf?.player === player._id ? pendingSkinsOf.ids : null
	);
	const skinOrder = $derived.by(() => {
		if (!pendingSkinIds) return player.skins;
		const ids = pendingSkinIds;
		const placed = ids.flatMap((id) => player.skins.filter((s) => s._id === id));
		const added = player.skins.filter((s) => !ids.includes(s._id));
		return [...placed, ...added].map((s, order) => ({ ...s, order }));
	});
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
	const tabs = $derived(
		profileTabs({
			order,
			content: {
				skins: true,
				about: hasDescription(player.description),
				setup: editorEditing || hasSetup(player.setup)
			},
			showAll: ownerEditing
		})
	);
	const visible = $derived(tabs.visible);
	// The Skins grid comes in by rows when the page is reached by a link (not on tab switches).
	const enter = useEntrance(() => q.value);

	const tabOf = (url: URL) => tabs.pick(url.searchParams.get("tab"));
	const active = $derived(tabOf(page.url));
	useTabs(tabOf);
	const hiddenCount = $derived(player.skins.filter((s) => s.hidden).length);

	const customOrder = $derived(canDragSkins(skins.parsed));
	const dragEnabled = $derived(ownerEditing && customOrder);

	const guard = useGuard();

	let addingSkin = $state(false);
	let requestingSkin = $state(false);
	const ownedSkinIds = $derived(new Set<string>(player.skins.map((s) => s._id)));

	// Edit on/off swaps every Setup card between its view and its editor, so the card nearest the
	// top of the screen (or the one whose pencil was clicked) is kept where it was.
	// Exported for the banner's "…" menu, which holds Edit on phones.
	export async function setEditing(on: boolean, anchor: () => HTMLElement | null = topmostCard) {
		if (!on && !guard.allow()) return false;
		await keepInPlace(anchor, () => {
			editing = on;
			rememberEditMode(on);
		});
		return true;
	}

	// The bar shows only the visible tabs, but the stored order has all of them.
	function moveTab(from: number, to: number) {
		pendingTabsOf = { player: player._id, tabs: moveVisible(order, visible, from, to) };
	}

	registerEditor({
		isDirty: () =>
			pendingTabs !== null && pendingTabs.join() !== resolveTabs(player.tab_order).join(),
		reset: () => (pendingTabsOf = null),
		save: () => sendProfile({ tab_order: order })
	});

	function moveSkin(from: number, to: number) {
		// Hidden skins keep their slots while the shown ones move around them.
		const ids = moveVisible(skinOrder, skins.results, from, to).map((s) => s._id);
		pendingSkinsOf = { player: player._id, ids };
	}

	registerEditor({
		isDirty: () =>
			pendingSkinIds !== null && pendingSkinIds.join() !== player.skins.map((s) => s._id).join(),
		reset: () => (pendingSkinsOf = null),
		save: () =>
			request("/api/me/skins", { method: "PATCH", body: { skin_ids: skinOrder.map((s) => s._id) } })
	});

	// openTab keeps the scroll (noScroll), so a switch made with the bar stuck would leave you deep
	// in the new panel. Instead the panel's top comes back to just under the bar.
	let content = $state<HTMLElement | null>(null);
	let bar = $state<HTMLElement | null>(null);
	let shownTab: ProfileTab | null = null;
	$effect(() => {
		const tab = active;
		const before = shownTab;
		shownTab = tab;
		if (!content || !bar || before === null || before === tab) return;
		const stuckAt = parseFloat(getComputedStyle(bar).top);
		// Where the bar sits when it isn't stuck: the first thing in the section, under its padding.
		const natural =
			content.getBoundingClientRect().top + parseFloat(getComputedStyle(content).paddingTop);
		if (natural < stuckAt) window.scrollTo({ top: window.scrollY + natural - stuckAt });
	});
</script>

<section
	bind:this={content}
	aria-label={t("public.profile.content")}
	class="flex min-w-0 flex-[999_1_560px] flex-col gap-4 pt-4"
>
	<!-- The URL is the only source of truth: a click asks openTab to change ?tab=, and the bar
	     follows `active`, so a cancelled navigation (unsaved changes) leaves it where it was.
	     The search goes along, as typed, even if it hasn't reached the address bar yet. -->
	<!-- One tab and nothing to edit: a bar with a single tab says nothing, so it goes. -->
	{#if visible.length > 1 || canEdit}
		<!-- Sticks right under the fixed 44px navbar (h-11), opaque so the cards pass under it. -->
		<Tabs.Root
			bind:ref={bar}
			bind:value={() => active, (tab) => openTab(tab)}
			activationMode="manual"
			class="sticky top-11 z-30 bg-surface"
		>
			<Tabs.List
				variant="line"
				aria-label={t("public.profile.sections")}
				class="w-full justify-start border-b border-layer-2"
			>
				<div
					class="flex flex-wrap gap-4"
					use:sortable={{ onMove: moveTab, disabled: !ownerEditing }}
				>
					{#each visible as tab (tab)}
						<div data-sortable-item animate:flip={{ duration: 150 }} class={SORTABLE_GHOST_CLASS}>
							<Tabs.Trigger
								value={tab}
								data-sortable-handle={ownerEditing || undefined}
								title={ownerEditing ? t("profile.drag.title") : undefined}
								class={cn(ownerEditing && "cursor-grab touch-manipulation")}
							>
								{#if ownerEditing}
									<span data-tab-grip class="flex text-text-muted" aria-hidden="true">
										<Icon name="grip-vertical" class="size-4" />
									</span>
								{/if}
								{t(LABELS[tab])}
								{#if tab === "skins"}
									<span class="text-body text-text-muted">{player.skins.length - hiddenCount}</span>
								{/if}
							</Tabs.Trigger>
						</div>
					{/each}
				</div>
				{#if canEdit}
					<!-- Phones: Edit and Settings move to the banner's "…" menu, so the tabs keep one line. -->
					<div class="ml-auto flex items-center gap-2 max-sm:hidden">
						<!-- A toggle, not a tab: it never changes the open tab, only shows the edit controls. -->
						<Toggle
							bind:pressed={() => editing, setEditing}
							title={t("profile.edit.title")}
							class="h-11 gap-2 px-3 text-body-strong text-text-muted hover:bg-layer-1 hover:text-text aria-pressed:bg-accent-color/15 aria-pressed:text-accent-color min-[900px]:h-8"
						>
							<Icon name="pencil" />
							{t(editing ? "profile.edit.on" : "profile.edit.off")}
							{#if editing}<span class="size-2 rounded-full bg-accent-color"></span>{/if}
						</Toggle>
						{#if isOwner}
							<Button
								variant="ghost"
								title={t("profile.settings.open_title")}
								class="h-11 gap-2 px-3 text-body-strong text-text-muted hover:bg-layer-1 hover:text-text min-[900px]:h-8"
								onclick={openSettings}
							>
								<Icon name="settings" />
								{t("profile.tab.settings")}
							</Button>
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
				placeholder={t("public.skins.search_placeholder")}
				total={showHidden ? player.skins.length : player.skins.length - hiddenCount}
			>
				{#snippet countAction()}
					{#if ownerEditing && !customOrder}
						<span class="text-caption text-text-muted">
							{t("profile.drag.skins_hint")}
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
							{showHidden
								? t("public.profile.show_fewer")
								: t("public.profile.show_all", { count: hiddenCount })}
						</button>
					{/if}
				{/snippet}
			</SearchToolbar>
			{#if skins.results.length === 0 && q.value.trim()}
				<SearchEmpty noun="skins" query={q.value} onclear={() => (q.value = "")} />
			{/if}
			<div
				class="common-grid enter-rows"
				data-enter={enter.on ? "" : undefined}
				use:sortable={{ onMove: moveSkin, disabled: !dragEnabled }}
			>
				{#each shownSkins.shown as skin, i (skin._id)}
					<div
						style="--i: {i}"
						data-sortable-item
						animate:flip={{ duration: 150 }}
						class={cn("relative", SORTABLE_GHOST_CLASS)}
					>
						<ProfileSkinCard {skin} {player} editable={editorEditing} removable={ownerEditing} />
						{#if dragEnabled}
							<!-- The card is mostly links, which never start a drag, so it gets a handle. -->
							<button
								type="button"
								data-sortable-handle
								aria-label={t("profile.drag.skin", { name: skin.name })}
								title={t("profile.drag.title")}
								class="absolute top-2 right-12 z-20 flex size-8 cursor-grab touch-none items-center justify-center rounded-md bg-layer-2 text-text shadow-float"
							>
								<Icon name="grip-vertical" />
							</button>
						{/if}
					</div>
				{/each}
				{#if ownerEditing && siteSkins}
					{#each requests as skinRequest (skinRequest._id)}
						<PendingRequestCard {skinRequest} />
					{/each}
					<button
						type="button"
						class="flex min-h-40 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-layer-3 text-body-strong text-text-muted transition-colors duration-fast hover:bg-layer-1 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color"
						onclick={() => (addingSkin = true)}
					>
						<Icon name="plus" class="size-6" />
						{t("profile.add_skin.card")}
					</button>
				{/if}
			</div>
			{#if siteSkins}
				<AddSkinDialog
					bind:open={addingSkin}
					skins={siteSkins}
					osuId={player.osu_id}
					ownedIds={ownedSkinIds}
					onrequest={() => {
						addingSkin = false;
						requestingSkin = true;
					}}
				/>
				<RequestSkinDialog bind:open={requestingSkin} pending={requests.length} />
			{/if}
			{#if shownSkins.remaining > 0}
				<Button variant="secondary" class="self-center" onclick={shownSkins.more}>
					{t("public.load_more")}
					<span class="text-text-muted tabular-nums">
						{t("public.load_more_left", { count: shownSkins.remaining })}
					</span>
				</Button>
			{/if}
		</div>
	{:else if active === "about"}
		<AboutPanel {player} editable={ownerEditing} onLeave={() => setEditing(false)} />
	{:else if active === "setup"}
		<SetupPanel {player} editing={editorEditing} />
	{/if}
</section>
