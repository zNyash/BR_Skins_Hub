<script lang="ts">
	import { resolve } from "$app/paths";
	import ReportMenu from "$comp/report-menu.svelte";
	import { t } from "$lib/i18n/t.svelte";
	import { can } from "$convex/lib/roles";
	import PlayerBadge from "$comp/player-badge.svelte";
	import { sortedBadges } from "$lib/badges";
	import Avatar from "$comp/avatar.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import PageMeta from "$comp/page-meta.svelte";
	import { page } from "$app/state";
	import { playerMeta } from "$lib/meta";
	import { claimView } from "./views";
	import { openTab } from "$lib/page-url.svelte";
	import { hasDescription } from "./profile-tabs";
	import { viewsLabel } from "./skin-card-meta";
	import ProfileSidebar from "./components/profile-sidebar.svelte";
	import HiddenBanner from "./components/hidden-banner.svelte";
	import ProfileTabs from "./components/profile-tabs.svelte";
	import { afterNavigate, goto, invalidate, invalidateAll, replaceState } from "$app/navigation";
	import { toast } from "svelte-sonner";
	import { request } from "$lib/api";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Button } from "@brskins/ui/primitives/button";
	import UnsavedBar from "$comp/unsaved-bar.svelte";
	import { provideGuard } from "$lib/unsaved/context.svelte";
	import { rememberEditMode } from "./edit-mode";
	import ThemeEditorShell from "./components/theme-editor-shell.svelte";
	import { openThemeEditor, themeEditor } from "./theme-editor.svelte";
	import SettingsWindow, { openSettings } from "./settings/settings-window.svelte";
	import { legacySettingsRedirect, openSection } from "./settings/settings-url";
	import { cn } from "@brskins/ui/utils";

	let { data } = $props();

	// Switching tabs unmounts the tab's editors, so with unsaved edits it's blocked like a link.
	provideGuard({
		tabSwitchKeepsDrafts: false,
		reload: () => invalidate(`app:player:${data.player.osu_id}`),
		get savedMessage() {
			return t("profile.saved");
		},
		get failedMessage() {
			return t("profile.save_failed");
		},
		// Saved: back to the visitor view, so the player sees the result (and stays there next visit).
		onSaved: () => {
			editing = false;
			rememberEditMode(false);
		}
	});

	// svelte-ignore state_referenced_locally
	let editing = $state(data.edit_mode === true);
	let tabs = $state<ProfileTabs | null>(null);

	// Remembers which cover failed, not just "a cover failed": moving to another player's page
	// (same component, new data) must not hide their banner too.
	let failedCover = $state<string | null>(null);

	const player = $derived(data.player);
	const badges = $derived(sortedBadges(player.badges));
	const isOwner = $derived(data.user?.player_id === player._id);
	// Admins can fill in anyone's Setup tab, e.g. for players who never log in.
	const canEdit = $derived(isOwner || can(data.user?.role, "content.edit"));
	const ownerEditing = $derived(isOwner && editing);
	// While the owner edits the About tab, the editor and its preview take the row; the sidebar goes under.
	let aboutWide = $state(false);
	// No bio, description or links: skip the sidebar so the skins take the full width.
	const hasSidebar = $derived(
		Boolean(player.bio?.trim()) ||
			hasDescription(player.description) ||
			(player.links?.length ?? 0) > 0 ||
			ownerEditing
	);
	// Staff edit other players' themes; on their own page they use the Theme card like anyone.
	const canEditTheme = $derived(!isOwner && can(data.user?.role, "themes.edit"));
	// Anyone signed in reports someone else's page; staff's dashboard link sits in the same menu.
	const canReport = $derived(data.user != null && data.user.osu_id !== player.osu_id);
	const dashboardHref = $derived(
		can(data.user?.role, "content.edit") ? resolve(`/dashboard/players/${player._id}`) : undefined
	);
	const themeInfo = $derived(data.page_theme);
	const canCopyTheme = $derived(Boolean(themeInfo?.copyable && data.user?.player_id && !isOwner));
	const credit = $derived(
		themeInfo?.copied_from_name
			? t("profile.theme.based_on", { name: themeInfo.copied_from_name })
			: null
	);
	let copying = $state(false);

	async function copyTheme() {
		const user = data.user;
		if (!user || copying) return;
		// A copy replaces the viewer's theme and hue, so only ask when there is something to lose.
		const losesHue = user.look.hue !== null && user.look.hue !== data.page_look.hue;
		if (user.look.theme !== null || losesHue) {
			const ok = await askConfirm({
				title: t("profile.theme.copy_title", { name: player.name }),
				description: t("profile.theme.copy_text", { name: player.name }),
				confirmLabel: t("profile.theme.copy"),
				cancelLabel: t("common.cancel")
			});
			if (!ok) return;
		}
		copying = true;
		try {
			await request("/api/me/theme/copy", { method: "POST", body: { osu_id: player.osu_id } });
			toast.success(t("profile.theme.copied"), {
				action: {
					label: t("profile.theme.copied_view"),
					onClick: () => goto(resolve(`/player/${user.osu_id}`))
				}
			});
			await invalidateAll();
		} catch (e) {
			toast.error(e instanceof Error ? e.message : t("profile.theme.copy_failed"));
		} finally {
			copying = false;
		}
	}
	const views = $derived(viewsLabel(player.views, t));
	const showCover = $derived(Boolean(player.cover_url) && player.cover_url !== failedCover);

	// The old Settings tab's address (?tab=settings) opens the window instead, on a first load or a
	// link followed from another page. The router is only ready a tick after the first navigation
	// finishes, so the change waits for it.
	afterNavigate(() => {
		if (!isOwner) return;
		const next = legacySettingsRedirect(page.url);
		// Only this page's query string changes; there's no route to resolve().
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		if (next) setTimeout(() => replaceState(next, { settings: "links" }));
	});

	// The window has its own save bar; the page's would show dimmed under it.
	const settingsShown = $derived(
		isOwner && !themeEditor.open && openSection(page.state, page.url) !== null
	);

	function editTheme({ fresh = false }: { fresh?: boolean } = {}) {
		// Already open (e.g. shrunk to the pill): bring it back without dropping the draft.
		if (themeEditor.open) {
			themeEditor.minimized = false;
			return;
		}
		const look = data.page_look;
		openThemeEditor(
			{ player_id: player._id, osu_id: player.osu_id, hue: look.hue, staff: !isOwner },
			!fresh && look.theme ? { theme: look.theme, hue: look.hue } : null,
			look.chroma
		);
	}

	// Re-runs when navigating to another player (same component, new data). The owner check
	// lives on the server; a failed count is ignored since the visitor can't act on it.
	$effect(() => {
		if (claimView(player._id)) {
			fetch(`/api/players/${player._id}/views`, { method: "POST" }).catch(() => {});
		}
	});
</script>

<PageMeta meta={playerMeta(player, page.url)} />
<main class="main">
	{#if player.disabled_at !== undefined && data.user?.osu_id === player.osu_id}
		<HiddenBanner />
	{/if}
	<!-- Named so it stays put while the tabs below dissolve (see layout.css). The data-morph parts
	     grow out of the player's row on the players list (see $lib/morph). -->
	<header
		data-morph-player={player.osu_id}
		class="w-full max-w-6xl px-2 [view-transition-name:profile-header] max-sm:px-4"
	>
		<!-- osu! profile covers are 2400×640, so the banner keeps that shape and only scales. Only a real
		     cover morphs: a missing or broken one just fades in with the page. -->
		<div
			data-morph={showCover ? "cover" : undefined}
			class="group relative aspect-2400/640 w-full overflow-hidden rounded-lg rounded-b-none bg-layer-1"
		>
			{#if data.user && (canReport || dashboardHref || canEditTheme || canEdit)}
				<ReportMenu
					target={{ type: "player", id: player._id, name: player.name }}
					{canReport}
					{dashboardHref}
					onEditTheme={canEditTheme ? editTheme : undefined}
					{editing}
					onToggleEdit={canEdit ? () => tabs?.setEditing(!editing) : undefined}
					onOpenSettings={isOwner ? openSettings : undefined}
				/>
			{/if}
			{#if showCover}
				<img
					src={player.cover_url}
					alt=""
					class="size-full object-cover"
					onerror={() => (failedCover = player.cover_url ?? null)}
				/>
			{:else}
				<div
					class="flex size-full items-center justify-center bg-linear-120 from-accent-color/15 to-transparent to-60%"
				>
					{#if ownerEditing}
						<p class="text-body">{t("profile.banner_relogin")}</p>
					{/if}
				</div>
			{/if}
			<div
				class="pointer-events-none absolute inset-0 bg-linear-to-t from-surface to-transparent to-60%"
			></div>
		</div>

		<!-- Avatar on the left; the name, then the badges, line up with its bottom edge. On phones the
		     badges get their own full-width row under the avatar, where they have room. -->
		<div
			class="relative -mt-16 grid grid-cols-[auto_minmax(0,1fr)] items-end gap-x-3 px-4 sm:grid-rows-[1fr_auto] sm:gap-x-4 sm:px-10"
		>
			<a
				href={`https://osu.ppy.sh/users/${player.osu_id}`}
				target="_blank"
				data-morph="avatar"
				class="sm:row-span-2"
			>
				<Avatar
					osuId={player.osu_id}
					size="lg"
					alt={t("public.profile.avatar_alt", { name: player.name })}
				/>
			</a>
			<!-- Name on the left, the view count on the right; stacked on phones so the name keeps room. -->
			<div
				class="flex min-w-0 items-center justify-between gap-2 pb-1 max-sm:flex-col max-sm:items-start max-sm:gap-0"
			>
				<div class="flex max-w-full min-w-0 items-center gap-2">
					<h1 data-morph="name" class="truncate text-page-title">{player.name}</h1>
					{#if player.previous_usernames && player.previous_usernames.length > 0}
						<!-- Old osu! names, so people who knew the player by one can tell it's them. -->
						<Popover class="flex flex-col gap-1 px-3 py-2">
							{#snippet trigger(props)}
								<button
									{...props}
									type="button"
									aria-label={t("public.profile.old_names")}
									title={t("public.profile.old_names")}
									class="flex size-8 shrink-0 press items-center justify-center rounded-md text-text-muted hover:bg-layer-2 hover:text-text"
								>
									<Icon name="history" class="size-4" />
								</button>
							{/snippet}
							<p class="text-label text-text-muted">{t("public.profile.also_known_as")}</p>
							<ul class="flex flex-col gap-1 text-body">
								{#each player.previous_usernames as name (name)}
									<li>{name}</li>
								{/each}
							</ul>
						</Popover>
					{/if}
				</div>
				<div class="flex shrink-0 items-center gap-3">
					{#if canCopyTheme}
						<Button variant="secondary" disabled={copying} onclick={copyTheme}>
							<Icon name="palette" class="size-4" />{t("profile.theme.copy")}
						</Button>
					{/if}
					{#if views}
						<p class="flex items-center gap-1 text-caption text-text-muted tabular-nums">
							<Icon name="eye" class="size-4" />{views}
						</p>
					{/if}
				</div>
			</div>
			{#if data.staff || badges.length > 0}
				<!-- What the player is or did for the site; each one opens to say what it means. -->
				<ul
					class="flex flex-wrap gap-2 pb-1 max-sm:col-span-2 max-sm:pt-3 sm:pt-1"
					aria-label={t("public.profile.badges")}
				>
					{#if data.staff}
						<li><PlayerBadge badge={{ staff: data.staff }} /></li>
					{/if}
					{#each badges as badge (badge.id)}
						<li><PlayerBadge {badge} /></li>
					{/each}
				</ul>
			{/if}
		</div>
	</header>

	<div class="mt-4 flex w-full max-w-6xl flex-wrap items-start gap-7 px-2 max-sm:px-4">
		{#if hasSidebar}
			<ProfileSidebar
				{player}
				editable={ownerEditing}
				onReadMore={() => openTab("about")}
				class={aboutWide ? "order-last" : undefined}
			/>
		{/if}
		<ProfileTabs
			bind:this={tabs}
			bind:wide={aboutWide}
			{player}
			{isOwner}
			{canEdit}
			siteSkins={data.site_skins}
			requests={data.requests}
			bind:editing
		/>
	</div>
	{#if credit}
		<p class="mt-6 w-full max-w-6xl px-2 text-caption text-text-muted max-sm:px-4">
			{#if themeInfo?.copied_from_osu_id}
				<a
					href={resolve(`/player/${themeInfo.copied_from_osu_id}`)}
					class="hover:text-text hover:underline">{credit}</a
				>
			{:else}
				{credit}
			{/if}
		</p>
	{/if}
</main>
<UnsavedBar class={cn("fixed", settingsShown && "hidden")} reserve />
{#if isOwner}
	<SettingsWindow {player} onEditTheme={editTheme} />
{/if}
<ThemeEditorShell />
