<script lang="ts">
	import { onMount, untrack } from "svelte";
	import { invalidate, pushState, replaceState } from "$app/navigation";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { currentUrl } from "$lib/page-url.svelte";
	import { editPageTheme, themeEditor } from "$lib/theme/theme-editor.svelte";
	import UnsavedBar from "$comp/unsaved-bar.svelte";
	import { pageGuard, provideGuard } from "$lib/unsaved/context.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { cn } from "@brskins/ui/utils";
	import ColorsAway from "./colors-away.svelte";
	import ColorsSection from "./colors-section.svelte";
	import { currentSection } from "./current-section.svelte";
	import { createSettingsDrafts } from "./drafts.svelte";
	import { createLeaveCheck } from "./leave-check";
	import LinksSection from "./links-section.svelte";
	import MotionSection from "./motion-section.svelte";
	import { closeSettings, rememberSection, takeStartOnList } from "./open-settings";
	import OthersSection from "./others-section.svelte";
	import OwnPageState from "./own-page-state.svelte";
	import { createOwnPage, onOwnProfile } from "./own-page.svelte";
	import SessionsSection from "./sessions-section.svelte";
	import { settingsGroups, settingsUrl, type SettingsSection } from "./settings-url";
	import VisibilitySection from "./visibility-section.svelte";

	const section = $derived(currentSection());

	const ownPage = createOwnPage();
	// Read once: the host makes a new window for each page.
	const onProfile = onOwnProfile(page.data);

	/** Only what Settings can change, so the page underneath isn't reloaded whole. */
	async function reloadSettings() {
		const [, , ownPageReloaded] = await Promise.all([
			invalidate("app:user"),
			invalidate(`app:player:${page.data.user?.osu_id}`),
			ownPage.reload()
		]);
		// Rejecting keeps the drafts: resetting them would bring back the old values.
		if (!ownPageReloaded) throw new Error(t("profile.settings.load_failed"));
	}

	const guard = provideGuard({
		tabSwitchKeepsDrafts: true,
		reload: reloadSettings,
		savedMessage: t("profile.settings.saved"),
		failedMessage: t("profile.save_failed")
	});

	// Made here, not in the sections: the content unmounts while the theme sheet is open, and the
	// pending changes wait for it.
	const drafts = createSettingsDrafts(ownPage, guard, onProfile);

	const hasPage = $derived(Boolean(page.data.user?.player_id));
	const groups = $derived(settingsGroups(hasPage));
	const sections = $derived(groups.flatMap((g) => g.sections));

	// The section open before the last change, so Back with pending changes can bring it back.
	let last = $state<SettingsSection | null>(null);
	// Back with pending changes turns `section` null until the effect below pushes it back; the
	// window keeps showing the last one meanwhile, so it never starts closing (or loses the shake).
	const shown = $derived(section ?? (guard.dirty || guard.saving ? last : null));
	// Closed until the window has mounted: a page that loads with ?settings then opens it like the
	// button does, scaling up with the fade, instead of showing it at once. Hidden, not unmounted,
	// while the theme sheet is open, so the pending changes wait.
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const open = $derived(mounted && shown !== null && !themeEditor.open);
	const current = $derived(sections.find((s) => s.id === shown));

	// Phones only: the section list in place of a section.
	let showList = $state(false);
	// Phones: a section slides in from the right when picked from the list, and the list comes back
	// from the left on Back, like a native settings app. Not when the window first opens.
	let nav = $state<"push" | "pop" | null>(null);

	// Links and Visibility need your page's data: loaded once each time the window opens.
	let loadedThisOpening = false;
	$effect(() => {
		const closed = shown === null;
		const needsOwnPage = shown === "links" || shown === "visibility";
		untrack(() => {
			if (closed) loadedThisOpening = false;
			if (!needsOwnPage || loadedThisOpening) return;
			loadedThisOpening = true;
			void ownPage.load();
		});
	});

	/* eslint-disable svelte/no-navigation-without-resolve */
	function show(id: SettingsSection) {
		if (showList) nav = "push";
		showList = false;
		if (id === shown) return;
		replaceState(settingsUrl(currentUrl(), id), { ...page.state, settings: id });
	}

	function close() {
		if (!guard.allow()) return;
		closeSettings();
	}

	// The page's save bar only shows once the window is gone, so its shake waits for that.
	let shakePageOnClosed = false;
	function showPage() {
		if (!guard.allow()) return;
		shakePageOnClosed = true;
		closeSettings();
	}

	function onOpenChangeComplete(isOpen: boolean) {
		if (isOpen || !shakePageOnClosed) return;
		shakePageOnClosed = false;
		pageGuard()?.shake();
	}

	const { mayLeave, pageLetsGo } = createLeaveCheck({
		settings: guard,
		page: pageGuard,
		showPage
	});

	function editTheme({ fresh }: { fresh: boolean }) {
		editPageTheme(page.data.player, page.data.page_look!, { staff: false, fresh });
	}

	$effect(() => {
		const now = section;
		untrack(() => {
			if (now !== null) {
				if (last === null) {
					nav = null;
					showList = takeStartOnList();
				}
				last = now;
				rememberSection(now);
				return;
			}
			// Back (or the phone's back gesture) is a shallow popstate, which never reaches
			// beforeNavigate, so the guard can't cancel it. Undo it instead: the same section comes
			// back and the bar shakes.
			if (last !== null && (guard.dirty || guard.saving) && !themeEditor.open) {
				pushState(settingsUrl(currentUrl(), last), {
					...page.state,
					settings: last,
					settingsOpened: true
				});
				guard.shake();
				return;
			}
			last = null;
		});
	});

	// Back while the theme sheet is open closes the window under it, and the pending changes have
	// nowhere to show. When the sheet closes (Save or Cancel), the window comes back on Colors.
	let sheetWasOpen = false;
	$effect(() => {
		const sheetOpen = themeEditor.open;
		untrack(() => {
			const closed = sheetWasOpen && !sheetOpen;
			sheetWasOpen = sheetOpen;
			if (closed && section === null && (guard.dirty || guard.saving)) {
				pushState(settingsUrl(currentUrl(), "colors"), {
					...page.state,
					settings: "colors",
					settingsOpened: true
				});
			}
		});
	});
	/* eslint-enable svelte/no-navigation-without-resolve */
</script>

<Dialog.Root {open} {onOpenChangeComplete}>
	<Dialog.Content
		showCloseButton={false}
		interactOutsideBehavior="ignore"
		onEscapeKeydown={(e) => {
			e.preventDefault();
			close();
		}}
		class={cn(
			"inset-0 flex h-dvh w-full max-w-none translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none p-0 sm:max-w-none",
			// Wide screens: one size for every section, set by the screen, so switching never resizes
			// the window. Longer sections scroll inside.
			"min-[900px]:inset-auto min-[900px]:top-1/2 min-[900px]:left-1/2 min-[900px]:h-[min(700px,92vh)] min-[900px]:w-[min(880px,94vw)] min-[900px]:-translate-x-1/2 min-[900px]:-translate-y-1/2 min-[900px]:rounded-xl min-[900px]:shadow-float",
			// A big window needs longer than the dialog's 100ms to read as opening; it leaves a bit
			// faster than it came. Phones: a full screen rises a little instead of scaling.
			"duration-slow data-closed:duration-base",
			"max-[899px]:ease-(--ease-drawer) max-[899px]:[--popup-scale:1] max-[899px]:motion-safe:data-ending-style:translate-y-6 max-[899px]:motion-safe:data-starting-style:translate-y-6"
		)}
	>
		<Dialog.Title class="sr-only">{t("profile.settings.title")}</Dialog.Title>

		<!-- Wide screens: the sidebar. -->
		<nav
			aria-label={t("profile.settings.title")}
			class="hidden min-h-0 w-58 shrink-0 flex-col gap-1 overflow-y-auto p-4 shadow-[inset_-1px_0_0_0_var(--layer-2)] min-[900px]:flex"
		>
			{#each groups as group, i (i)}
				{#if group.label}
					<h2
						class="px-2 pt-3 pb-1 text-caption font-semibold tracking-wide text-text-muted uppercase first:pt-1"
					>
						{t(group.label)}
					</h2>
				{:else if i > 0}
					<div class="h-3 shrink-0" aria-hidden="true"></div>
				{/if}
				{#each group.sections as item (item.id)}
					<button
						type="button"
						aria-current={item.id === section ? "page" : undefined}
						class={cn(
							"flex h-8 items-center gap-2 rounded-md px-2 text-left text-body-strong transition-colors duration-fast",
							item.id === section
								? "bg-layer-3 text-text"
								: "text-text-muted hover:bg-layer-2 hover:text-text"
						)}
						onclick={() => show(item.id)}
					>
						<Icon name={item.icon} class="size-4 shrink-0" />
						<span class="truncate">{t(item.label)}</span>
					</button>
				{/each}
			{/each}
		</nav>

		<!-- Phones: the section list, a full screen of its own. -->
		{#if showList}
			<div
				class={cn(
					"flex min-h-0 flex-1 flex-col min-[900px]:hidden",
					nav === "pop" && "animate-in duration-slow ease-(--ease-drawer) slide-in-from-left-[30%]"
				)}
			>
				<div class="flex items-center gap-2 p-4 shadow-[0_1px_0_0_var(--layer-2)]">
					<span class="size-11 shrink-0" aria-hidden="true"></span>
					<span class="flex-1 text-center text-card-title" aria-hidden="true">
						{t("profile.settings.title")}
					</span>
					<Button
						variant="ghost"
						size="icon"
						class="size-11"
						aria-label={t("profile.settings.close")}
						onclick={close}
					>
						<Icon name="x" class="size-5" />
					</Button>
				</div>
				<nav
					aria-label={t("profile.settings.title")}
					class="flex flex-1 flex-col gap-6 overflow-y-auto p-4"
				>
					{#each groups as group, i (i)}
						<div class="flex flex-col gap-2">
							{#if group.label}
								<h2 class="px-1 text-caption font-semibold tracking-wide text-text-muted uppercase">
									{t(group.label)}
								</h2>
							{/if}
							<div
								class="flex flex-col overflow-hidden rounded-lg bg-layer-2 [&>*+*]:shadow-[0_-1px_0_0_var(--layer-3)]"
							>
								{#each group.sections as item (item.id)}
									<button
										type="button"
										class="flex min-h-12 items-center gap-2 p-3 text-left text-body-strong transition-colors duration-fast hover:bg-layer-3"
										onclick={() => show(item.id)}
									>
										<Icon name={item.icon} class="size-4 shrink-0 text-text-muted" />
										<span class="flex-1 truncate">{t(item.label)}</span>
										<Icon name="chevron-right" class="size-4 shrink-0 text-text-muted" />
									</button>
								{/each}
							</div>
						</div>
					{/each}
					{#if guard.dirty}
						<!-- Room for the save bar, so it never covers the last section. -->
						<div class="h-24 shrink-0" aria-hidden="true"></div>
					{/if}
				</nav>
			</div>
		{/if}

		<!-- The open section. -->
		<div
			class={cn(
				"relative min-h-0 min-w-0 flex-1 flex-col",
				showList ? "hidden min-[900px]:flex" : "flex",
				// Starts each time the column goes from hidden to shown, so every pick from the list.
				nav === "push" &&
					"max-[899px]:animate-in max-[899px]:duration-slow max-[899px]:ease-(--ease-drawer) max-[899px]:slide-in-from-right"
			)}
		>
			<!-- Phones: the top bar, back to the list. -->
			<div class="flex items-center gap-2 p-4 shadow-[0_1px_0_0_var(--layer-2)] min-[900px]:hidden">
				<Button
					variant="ghost"
					size="icon"
					class="size-11"
					aria-label={t("profile.settings.back")}
					onclick={() => {
						nav = "pop";
						showList = true;
					}}
				>
					<Icon name="chevron-left" class="size-5" />
				</Button>
				<span class="flex-1 text-center text-card-title" aria-hidden="true">
					{current && t(current.label)}
				</span>
				<span class="size-11 shrink-0" aria-hidden="true"></span>
			</div>

			<!-- Wide screens: outside the scroll, so it stays in the corner. It fits in the section's
			     40px padding, so it never sits over the content. -->
			<Button
				variant="ghost"
				size="icon"
				class="absolute top-2 right-2 z-10 hidden text-text-muted hover:text-text min-[900px]:inline-flex min-[900px]:size-8"
				aria-label={t("profile.settings.close")}
				onclick={close}
			>
				<Icon name="x" class="size-4" />
			</Button>

			<!-- The scrollbar's room is always kept, so sections that scroll aren't narrower. -->
			<div
				class="flex min-h-0 flex-1 flex-col gap-6 overflow-y-auto p-4 min-[900px]:p-10 min-[900px]:[scrollbar-gutter:stable]"
			>
				<h2 class="text-section-title max-[899px]:sr-only">
					{current && t(current.label)}
				</h2>
				{#if shown === "links" || shown === "visibility"}
					{#if !ownPage.value}
						<OwnPageState failed={ownPage.failed} onretry={ownPage.load} />
					{:else if shown === "links"}
						<LinksSection links={drafts.links} />
					{:else}
						<VisibilitySection ownPage={ownPage.value} {pageLetsGo} reload={reloadSettings} />
					{/if}
				{:else if shown === "colors"}
					{#if drafts.colors}
						<ColorsSection colors={drafts.colors} onEditTheme={editTheme} />
					{:else}
						<ColorsAway {mayLeave} />
					{/if}
				{:else if shown === "appearance"}
					{#if hasPage}
						<OthersSection prefs={drafts.prefs} />
					{/if}
					<MotionSection />
				{:else if shown === "sessions"}
					<SessionsSection {mayLeave} />
				{/if}
				<!-- Wide screens: inside the scroll so its spacer adds room at the end; placed against
				     the section column, so it floats over the content without scrolling. On phones
				     only the spacer shows here. -->
				<UnsavedBar reserve class="absolute max-[899px]:hidden" />
			</div>
		</div>

		<!-- Phones: one bar for both screens, at the bottom above the safe area, so the list can
		     still save and a blocked close shakes a bar you can see. -->
		<UnsavedBar
			class="absolute bottom-[calc(1rem+env(safe-area-inset-bottom))] min-[900px]:hidden"
		/>
	</Dialog.Content>
</Dialog.Root>
