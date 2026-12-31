<script lang="ts">
	import { prefersReducedMotion } from "@brskins/ui/motion";
	import { t } from "$lib/i18n/t.svelte";
	import { STAGE_LABELS } from "./stage-labels";
	import { invalidate, pushState, replaceState } from "$app/navigation";
	import { page } from "$app/state";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { seedLucide } from "@brskins/ui/lucide-icon";
	import { Input } from "@brskins/ui/primitives/input";
	import { cn } from "@brskins/ui/utils";
	import BoardColumn from "./components/board-column.svelte";
	import CardDrawer from "./components/card-drawer.svelte";
	import GroupNameDialog from "./components/group-name-dialog.svelte";
	import ShippedStrip from "./components/shipped-strip.svelte";
	import { BoardDrag } from "./board-drag.svelte";
	import { RoadmapBoard } from "./board.svelte";
	import { openCardId } from "./open-card";
	import { currentUrl } from "$lib/page-url.svelte";
	import { getDashboardLayout } from "../context";
	import type { Stage } from "$convex/lib/roadmap";
	import PageFrame from "../components/page-frame.svelte";

	const COLUMNS: { stage: Exclude<Stage, "shipped">; icon: string }[] = [
		{ stage: "ideas", icon: "lightbulb" },
		{ stage: "backlog", icon: "inbox" },
		{ stage: "planning", icon: "pencil-ruler" },
		{ stage: "building", icon: "hammer" }
	];

	let { data } = $props();

	const layout = getDashboardLayout();

	// svelte-ignore state_referenced_locally
	const board = new RoadmapBoard(data.cards, !data.canEdit);
	// svelte-ignore state_referenced_locally
	seedLucide(data.icons);
	const drag = new BoardDrag(board);
	let query = $state("");
	let shippedOpen = $state(false);
	let drafting = $state(false);
	let draft = $state("");

	// The open card lives in ?card=, set with shallow routing: a link opens it directly, Back
	// closes it (the phone's back gesture too) and the board never remounts.
	// page.url is read only to re-run this when a navigation lands: on an in-app visit (a link from
	// Home) the page is created before the address bar changes, so the first read has no ?card=.
	const openId = $derived.by(() => {
		void page.url;
		return openCardId(page.state, currentUrl());
	});

	function cardUrl(id: string | null) {
		const url = new URL(page.url);
		if (id) url.searchParams.set("card", id);
		else url.searchParams.delete("card");
		return url;
	}

	// Only this page's query string changes; there's no route to resolve().
	/* eslint-disable svelte/no-navigation-without-resolve */
	function openCard(id: string) {
		if (openId) replaceState(cardUrl(id), { ...page.state, card: id });
		else pushState(cardUrl(id), { card: id, cardOpened: true });
	}

	function closeCard() {
		if (page.state.cardOpened) history.back();
		else replaceState(cardUrl(null), { card: null });
	}
	/* eslint-enable svelte/no-navigation-without-resolve */

	function addIdea() {
		const title = draft.trim();
		draft = "";
		if (!title) return;
		board.save({ kind: "create", tempId: crypto.randomUUID(), title, stage: "ideas", first: true });
	}

	function onDraftKeydown(event: KeyboardEvent) {
		if (event.key === "Enter") {
			event.preventDefault();
			addIdea();
		} else if (event.key === "Escape") {
			drafting = false;
			draft = "";
		}
	}

	// --- Phone: one column per screen, scroll-snapped; the pills follow the scroll ---
	const PAGES = [...COLUMNS.map((c) => c.stage), "shipped"] as const;
	let boardEl = $state<HTMLElement>();
	let stagePage = $state(0);

	function onBoardScroll() {
		if (layout.isDesktop || !boardEl) return;
		const step = boardEl.scrollWidth / PAGES.length;
		stagePage = Math.round(boardEl.scrollLeft / step);
	}

	function showPage(index: number) {
		const target = boardEl?.children[Math.max(0, Math.min(PAGES.length - 1, index))];
		const smooth = !prefersReducedMotion();
		target?.scrollIntoView({
			behavior: smooth ? "smooth" : "auto",
			inline: "start",
			block: "nearest"
		});
	}

	// Holding a dragged card at the screen's edge shows the next column.
	$effect(() => {
		drag.edge = layout.isDesktop ? null : (dir) => showPage(stagePage + dir);
	});

	// Ctrl+Z / Ctrl+Y (Cmd on macOS, and Shift+Z for redo) put moves back, except while typing.
	function onUndoKeys(event: KeyboardEvent) {
		if (!(event.ctrlKey || event.metaKey) || event.altKey) return;
		const target = event.target;
		const typing = "input, textarea, select, [contenteditable]:not([contenteditable=false])";
		if (target instanceof Element && target.closest(typing)) return;
		const key = event.key.toLowerCase();
		const redo = key === "y" || (key === "z" && event.shiftKey);
		if (key !== "z" && !redo) return;
		event.preventDefault();
		if (redo) board.redo();
		else board.undo();
	}

	// A fresh load (a save that came back, another device, the CLI) replaces the local board.
	$effect(() => board.reset(data.cards));
	$effect(() => seedLucide(data.icons));
</script>

<svelte:window onfocus={() => invalidate("app:roadmap")} onkeydown={onUndoKeys} />

<PageFrame title={t("dashboard.section.roadmap")} width="full" scroll={false}>
	{#snippet actions()}
		<div
			class="relative order-last w-full min-[900px]:order-none min-[900px]:ml-auto min-[900px]:w-64"
		>
			<Icon
				name="search"
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
			/>
			<!-- 16px on touch, or iOS zooms into the field. -->
			<Input
				bind:value={query}
				placeholder={t("dashboard.roadmap.search")}
				aria-label={t("dashboard.roadmap.search")}
				class="pl-9 [@media(pointer:coarse)]:text-base"
			/>
		</div>
		{#if !board.readOnly}
			<Button class="ml-auto min-[900px]:ml-0" onclick={() => (drafting = true)}>
				<Icon name="plus" class="size-4" />
				{t("dashboard.roadmap.idea")}
			</Button>
		{/if}
	{/snippet}

	{#if !layout.isDesktop}
		<nav
			aria-label={t("dashboard.roadmap.stages")}
			class="-mx-4 flex gap-2 overflow-x-auto px-4 [scrollbar-width:none]"
		>
			{#each PAGES as stage, i (stage)}
				{@const count = board.columns[stage].length}
				<button
					type="button"
					aria-current={stagePage === i ? "true" : undefined}
					class={cn(
						"flex shrink-0 touch-manipulation items-center gap-2 rounded-full px-3 py-1 text-label select-none",
						stagePage === i
							? "bg-layer-3 text-text"
							: "bg-layer-1 text-text-muted active:bg-layer-2"
					)}
					onclick={() => showPage(i)}
				>
					{t(STAGE_LABELS[stage])}
					<span class="tabular-nums opacity-70">{count}</span>
				</button>
			{/each}
		</nav>
	{/if}

	<div
		bind:this={boardEl}
		onscroll={onBoardScroll}
		class={cn(
			"flex min-h-0 flex-1 gap-3 overflow-x-auto",
			!layout.isDesktop &&
				"-mx-4 snap-x snap-mandatory scroll-px-4 overscroll-x-contain px-4 [scrollbar-width:none]"
		)}
	>
		{#each COLUMNS as column (column.stage)}
			<div
				class={cn(
					"flex min-h-0",
					layout.isDesktop ? "min-w-64 flex-1" : "w-full shrink-0 snap-start"
				)}
			>
				<BoardColumn
					label={t(STAGE_LABELS[column.stage])}
					icon={column.icon}
					list={column.stage}
					{board}
					{drag}
					cards={board.columns[column.stage]}
					all={board.cards}
					{query}
					{openId}
					sunk={column.stage === "ideas"}
					onOpen={openCard}
				>
					{#snippet top()}
						{#if column.stage === "ideas" && drafting}
							<!-- Not autofocus: Svelte skips it while the Idea button still has focus. -->
							<input
								bind:value={draft}
								{@attach (el) => el.focus()}
								placeholder={t("dashboard.roadmap.new_idea_placeholder")}
								aria-label={t("dashboard.roadmap.new_idea")}
								class="rounded-md bg-layer-2 px-3 py-2 text-body outline-2 -outline-offset-2 outline-accent-color placeholder:text-text-muted [@media(pointer:coarse)]:text-base"
								onkeydown={onDraftKeydown}
								onblur={() => {
									addIdea();
									drafting = false;
								}}
							/>
						{/if}
					{/snippet}
				</BoardColumn>
			</div>
		{/each}
		{#if layout.isDesktop}
			<ShippedStrip cards={board.columns.shipped} bind:expanded={shippedOpen} onOpen={openCard} />
		{:else}
			<div class="flex min-h-0 w-full shrink-0 snap-start">
				<ShippedStrip cards={board.columns.shipped} expanded fill onOpen={openCard} />
			</div>
		{/if}
	</div>
</PageFrame>

<CardDrawer {board} {drag} id={openId} onClose={closeCard} onOpen={openCard} />
<GroupNameDialog {board} {drag} />
