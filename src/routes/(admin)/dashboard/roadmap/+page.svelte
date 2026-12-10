<script lang="ts">
	import { invalidate, pushState, replaceState } from "$app/navigation";
	import { page } from "$app/state";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import BoardColumn from "./components/board-column.svelte";
	import CardDrawer from "./components/card-drawer.svelte";
	import GroupNameDialog from "./components/group-name-dialog.svelte";
	import ShippedStrip from "./components/shipped-strip.svelte";
	import { BoardDrag } from "./board-drag.svelte";
	import { RoadmapBoard } from "./board.svelte";
	import type { Stage } from "$convex/lib/roadmap";

	const COLUMNS: { stage: Exclude<Stage, "shipped">; label: string }[] = [
		{ stage: "ideas", label: "Ideas" },
		{ stage: "backlog", label: "Backlog" },
		{ stage: "planning", label: "Planning" },
		{ stage: "building", label: "Building" }
	];

	let { data } = $props();

	// svelte-ignore state_referenced_locally
	const board = new RoadmapBoard(data.cards);
	const drag = new BoardDrag(board);
	let query = $state("");
	let shippedOpen = $state(false);
	let drafting = $state(false);
	let draft = $state("");

	// The open card lives in ?card=, set with shallow routing: a link opens it directly, Back
	// closes it (the phone's back gesture too) and the board never remounts.
	const openId = $derived(page.url.searchParams.get("card"));

	function cardUrl(id: string | null) {
		const url = new URL(page.url);
		if (id) url.searchParams.set("card", id);
		else url.searchParams.delete("card");
		return url;
	}

	// Only this page's query string changes; there's no route to resolve().
	/* eslint-disable svelte/no-navigation-without-resolve */
	function openCard(id: string) {
		if (openId) replaceState(cardUrl(id), page.state);
		else pushState(cardUrl(id), { cardOpened: true });
	}

	function closeCard() {
		if (page.state.cardOpened) history.back();
		else replaceState(cardUrl(null), {});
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

	// A fresh load (a save that came back, another device, the CLI) replaces the local board.
	$effect(() => board.reset(data.cards));
</script>

<svelte:window onfocus={() => invalidate("app:roadmap")} />

<div class="flex h-full flex-col gap-4 p-4">
	<header class="flex flex-wrap items-center gap-3">
		<h1 class="text-page-title">Roadmap</h1>
		<div class="relative ml-auto w-full max-w-64 min-[900px]:w-64">
			<Icon
				name="search"
				class="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-text-muted"
			/>
			<Input bind:value={query} placeholder="Search cards" aria-label="Search cards" class="pl-9" />
		</div>
		<Button onclick={() => (drafting = true)}>
			<Icon name="plus" class="size-4" />
			Idea
		</Button>
	</header>

	<div class="flex min-h-0 flex-1 gap-3 overflow-x-auto">
		{#each COLUMNS as column (column.stage)}
			<div class="flex min-h-0 min-w-64 flex-1">
				<BoardColumn
					label={column.label}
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
							<!-- svelte-ignore a11y_autofocus -->
							<input
								bind:value={draft}
								autofocus
								placeholder="New idea, Enter to add"
								aria-label="New idea"
								class="rounded-md bg-layer-2 px-3 py-2 text-body outline-2 -outline-offset-2 outline-accent-color placeholder:text-text-muted"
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
		<ShippedStrip cards={board.columns.shipped} bind:expanded={shippedOpen} onOpen={openCard} />
	</div>
</div>

<CardDrawer {board} {drag} id={openId} onClose={closeCard} onOpen={openCard} />
<GroupNameDialog {board} {drag} />
