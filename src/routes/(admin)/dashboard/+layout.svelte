<script lang="ts">
	import { page } from "$app/state";
	import { dashboardTitle } from "./dashboard-title";
	import { onMount } from "svelte";
	import { MediaQuery } from "svelte/reactivity";
	import { setDashboardLayout } from "./context";
	import {
		DEFAULT_LAYOUT,
		RAIL,
		serializeLayout,
		showPinned,
		type DashboardLayout
	} from "./dashboard-layout";
	import BottomTabs from "./shell/bottom-tabs.svelte";
	import Rail from "./shell/rail.svelte";
	import NoAccess from "./components/no-access.svelte";
	import { sectionAt } from "./sections";
	import { linkGroups } from "./setup-link-groups";
	import { can } from "$convex/lib/roles";
	import UnsavedBar from "$comp/unsaved-bar.svelte";
	import { providePageGuard } from "$lib/unsaved/context.svelte";
	import { settingsOpen } from "$lib/settings/launcher";
	import { cn } from "@brskins/ui/utils";
	import { t } from "$lib/i18n/t.svelte";

	let { data, children } = $props();

	// Editor tabs share one draft, so switching them keeps the edits.
	providePageGuard({
		tabSwitchKeepsDrafts: true,
		get failedMessage() {
			return t("dashboard.save_failed");
		}
	});

	// svelte-ignore state_referenced_locally
	let layout = $state<DashboardLayout>({ ...data.layout });
	let innerWidth = $state<number>();
	// Wide by default so the server renders the saved (pinned) sidebar without a flash.
	const desktop = new MediaQuery("min-width: 900px", true);
	let mounted = $state(false);

	const pinned = $derived(desktop.current && showPinned(layout, innerWidth ?? Infinity));
	// Below 1200px the rail can't stay open, so the toggle and Ctrl+B do nothing there.
	const canPin = $derived(
		desktop.current && showPinned({ ...layout, pinned: true }, innerWidth ?? Infinity)
	);

	function save() {
		document.cookie = serializeLayout($state.snapshot(layout));
	}

	function setRail(px: number | null) {
		layout.rail = px ?? DEFAULT_LAYOUT.rail;
		save();
	}

	function setEditor(px: number | null) {
		layout.editor = px ?? DEFAULT_LAYOUT.editor;
		save();
	}

	function togglePin() {
		layout.pinned = !layout.pinned;
		save();
	}

	function onKeydown(event: KeyboardEvent) {
		if (
			event.repeat ||
			!canPin ||
			!(event.ctrlKey || event.metaKey) ||
			event.key.toLowerCase() !== "b"
		)
			return;
		const target = event.target as HTMLElement | null;
		if (target?.closest("input, textarea, select, [contenteditable]:not([contenteditable=false])"))
			return;
		event.preventDefault();
		togglePin();
	}

	setDashboardLayout({
		get layout() {
			return layout;
		},
		get isDesktop() {
			return desktop.current;
		},
		setEditor
	});

	// The setups pill counts the typed devices waiting, from the lists already loaded here, so it
	// moves as soon as a link or an ignore re-runs them.
	const pending = $derived({
		...data.pending,
		setups: linkGroups(data.lists.players, data.lists.devices, data.lists.ignored_models).filter(
			(g) => !g.ignored
		).length
	});

	// A direct link to a section this role can't use shows "no access" instead of the page.
	const allowed = $derived.by(() => {
		const section = sectionAt(page.url.pathname);
		return !section || can(data.user?.role, section.permission, data.user?.translator);
	});

	onMount(() => (mounted = true));
</script>

<svelte:head>
	<title>{dashboardTitle(page.url.pathname, data.lists, t)}</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<svelte:window bind:innerWidth onkeydown={onKeydown} />

<div class="flex h-full">
	<!-- Until the page knows its width, both shells render and CSS shows the right one, so
	     phones never flash the rail and the rail never jumps width. -->
	{#if !mounted || desktop.current}
		<div class="contents max-[899px]:hidden">
			<Rail
				{pinned}
				{canPin}
				width={layout.rail}
				min={RAIL.min}
				max={RAIL.max}
				playerCount={data.lists.players.length}
				skinCount={data.lists.skins.length}
				deviceCount={data.lists.devices.length}
				{pending}
				onResize={(px) => (layout.rail = px)}
				onCommit={setRail}
				onTogglePin={togglePin}
			/>
		</div>
	{/if}
	<div class="flex min-w-0 flex-1 flex-col">
		<div class="relative min-h-0 flex-1">
			{#if allowed}
				{@render children()}
			{:else}
				<NoAccess />
			{/if}
			<!-- Settings has its own save bar. -->
			<UnsavedBar class={cn("absolute", settingsOpen() && "hidden")} />
		</div>
		{#if !mounted || !desktop.current}
			<div class="shrink-0 min-[900px]:hidden">
				<BottomTabs {pending} />
			</div>
		{/if}
	</div>
</div>
