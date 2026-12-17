<script lang="ts">
	import { page } from "$app/state";
	import { untrack } from "svelte";
	import { t } from "$lib/i18n/t.svelte";
	import InboxBell from "$comp/inbox-bell.svelte";
	import * as Drawer from "@brskins/ui/primitives/drawer";
	import { groupOf, navTree, type GroupId } from "../sections";
	import NavList from "./nav-list.svelte";
	import ProfileRow from "./profile-row.svelte";

	// The phone's "You" drawer: your profile, then every page in the same groups as desktop.
	let { open = $bindable(false), pendingRequests }: { open?: boolean; pendingRequests: number } =
		$props();

	const user = $derived(page.data.user);
	const tree = $derived(navTree(user?.role, user?.translator));
	let group = $state<GroupId | "">(untrack(() => groupOf(page.url.pathname) ?? "content"));
	$effect(() => {
		const path = page.url.pathname;
		untrack(() => (group = groupOf(path) ?? "content"));
	});
	let menuOpen = $state(false);
	let inboxOpen = $state(false);
	let list = $state<HTMLElement>();

	// An opened group scrolls into view inside the drawer.
	$effect(() => {
		if (!group) return;
		const item = list?.querySelector(`[data-state=open][data-slot=accordion-item]`);
		requestAnimationFrame(() => item?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
	});

	// The profile items fold back whenever the drawer closes.
	$effect(() => {
		if (!open) menuOpen = false;
	});

	function bell() {
		open = false;
		inboxOpen = true;
	}
</script>

<Drawer.Root bind:open>
	<Drawer.Content class="pb-[calc(16px+env(safe-area-inset-bottom))]">
		<Drawer.Title class="sr-only">{t("dashboard.title")}</Drawer.Title>
		<div
			bind:this={list}
			class="flex flex-col gap-1 overflow-y-auto overscroll-contain px-2 pt-2 [scrollbar-width:none]"
		>
			{#if user}
				<ProfileRow {user} inline bind:menuOpen onbell={bell} onnavigate={() => (open = false)} />
				<div class="mx-1 h-px shrink-0 bg-layer-2"></div>
			{/if}
			<NavList
				{tree}
				bind:open={group}
				dense={false}
				pending={{ requests: pendingRequests }}
				onnavigate={() => (open = false)}
			/>
		</div>
	</Drawer.Content>
</Drawer.Root>

<InboxBell sheet trigger={false} bind:open={inboxOpen} />
