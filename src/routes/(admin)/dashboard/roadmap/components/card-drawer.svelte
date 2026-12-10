<script lang="ts">
	import { onMount } from "svelte";
	import { formatDay } from "@brskins/ui/dates";
	import { Icon } from "@brskins/ui/icon";
	import * as Drawer from "@brskins/ui/primitives/drawer";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Select from "@brskins/ui/primitives/select";
	import * as Sheet from "@brskins/ui/primitives/sheet";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { cn } from "@brskins/ui/utils";
	import {
		SIZES,
		STAGES,
		progress,
		topOf,
		type Card,
		type Size,
		type Stage
	} from "$convex/lib/roadmap";
	import { getDashboardLayout } from "../../context";
	import InsideList from "./inside-list.svelte";
	import type { BoardDrag } from "../board-drag.svelte";
	import type { CardPatch, RoadmapBoard } from "../board.svelte";

	const STAGE_LABEL: Record<Stage, string> = {
		ideas: "Ideas",
		backlog: "Backlog",
		planning: "Planning",
		building: "Building",
		shipped: "Shipped"
	};
	const label = "text-label text-text-muted";

	let {
		board,
		drag,
		id,
		onClose,
		onOpen
	}: {
		board: RoadmapBoard;
		drag: BoardDrag;
		id: string | null;
		onClose: () => void;
		onOpen: (id: string) => void;
	} = $props();

	const layout = getDashboardLayout();
	// A sheet that's already open when the page loads (a ?card= link) never slides in.
	let mounted = $state(false);
	onMount(() => (mounted = true));
	const card = $derived(board.cards.find((c) => c._id === id) ?? null);
	const isOpen = $derived(mounted && !!card);
	const parent = $derived(
		card?.parent_id ? board.cards.find((c) => c._id === card.parent_id) : null
	);
	const children = $derived(
		card ? board.cards.filter((c) => c.parent_id === card._id).sort((a, b) => a.rank - b.rank) : []
	);
	const counts = $derived(card ? progress(board.cards, card._id) : null);
	const topLevel = $derived(board.cards.filter((c) => !c.parent_id));
	const needOptions = $derived(
		topLevel.filter((c) => c._id !== card?._id && !card?.needs?.includes(c._id))
	);

	// Text fields keep what's being typed; they save when the field loses focus.
	let text = $state({ title: "", summary: "", notes: "", spec: "", plan: "", pr: "" });
	let loadedFor = "";
	$effect(() => {
		if (!card || card._id === loadedFor) return;
		loadedFor = card._id;
		text = {
			title: card.title,
			summary: card.summary ?? "",
			notes: card.notes ?? "",
			spec: card.spec ?? "",
			plan: card.plan ?? "",
			pr: card.pr ? String(card.pr) : ""
		};
	});

	function save(patch: CardPatch) {
		if (card) board.save({ kind: "update", id: card._id, patch });
	}

	function commit(field: "title" | "summary" | "notes" | "spec" | "plan") {
		if (!card) return;
		const value = text[field].trim();
		if (value === (card[field] ?? "")) return;
		if (field === "title") {
			if (value) save({ title: value });
			else text.title = card.title;
			return;
		}
		save({ [field]: value || null });
	}

	function commitPr() {
		if (!card) return;
		const pr = Number(text.pr.replace(/\D/g, "")) || null;
		if (pr !== (card.pr ?? null)) save({ pr });
		text.pr = pr ? String(pr) : "";
	}

	function setStage(stage: Stage) {
		if (!card || card.parent_id || stage === card.stage) return;
		const column = board.cards.filter((c) => !c.parent_id && c.stage === stage);
		const rank = column.length ? Math.max(...column.map((c) => c.rank)) + 1 : 0;
		board.save({ kind: "move", id: card._id, parent_id: null, stage, rank });
	}

	const titleOf = (needId: string) =>
		board.cards.find((c) => c._id === needId)?.title ?? "Deleted card";
	const shippedTop = (needId: string) => {
		const need = board.cards.find((c) => c._id === needId);
		return need ? topOf(board.cards, needId).stage === "shipped" : true;
	};
</script>

{#snippet body(c: Card)}
	<div class="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 pt-0 *:shrink-0">
		<div class="flex flex-wrap items-center gap-2 pr-10 text-caption text-text-muted">
			{#if parent}
				<button
					type="button"
					class="flex items-center gap-1 rounded-sm hover:text-text"
					onclick={() => onOpen(parent._id)}
				>
					<Icon name="chevron-left" class="size-4" />Inside {parent.title}
				</button>
			{:else}
				<Select.Root type="single" value={c.stage} onValueChange={(v) => setStage(v as Stage)}>
					<Select.Trigger class="h-8 bg-layer-2 hover:bg-layer-3" aria-label="Stage">
						{STAGE_LABEL[c.stage]}
					</Select.Trigger>
					<Select.Content>
						{#each STAGES as stage (stage)}
							<Select.Item value={stage} label={STAGE_LABEL[stage]} />
						{/each}
					</Select.Content>
				</Select.Root>
			{/if}
			<Select.Root
				type="single"
				value={c.size ?? ""}
				onValueChange={(v) => save({ size: (v || null) as Size | null })}
			>
				<Select.Trigger class="h-8 bg-layer-2 hover:bg-layer-3" aria-label="Size">
					{c.size ? `Size ${c.size}` : "No size"}
				</Select.Trigger>
				<Select.Content>
					<Select.Item value="" label="No size" />
					{#each SIZES as size (size)}
						<Select.Item value={size} label={size} />
					{/each}
				</Select.Content>
			</Select.Root>
			<span class="tabular-nums">
				{#if c.created_at}Added {formatDay(c.created_at)}{/if}
				{#if c.shipped_at}· shipped {formatDay(c.shipped_at)}{/if}
			</span>
		</div>

		<textarea
			bind:value={text.title}
			rows="1"
			aria-label="Title"
			class="-mx-2 field-sizing-content resize-none rounded-md bg-transparent px-2 py-1 text-section-title outline-none hover:bg-layer-2 focus:bg-layer-2"
			onblur={() => commit("title")}
			onkeydown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
		></textarea>

		<label class="flex flex-col gap-1">
			<span class={label}>Summary</span>
			<Textarea
				bind:value={text.summary}
				rows={2}
				placeholder="One or two lines, shown on the card"
				class="field-sizing-content min-h-16"
				onblur={() => commit("summary")}
			/>
		</label>

		<div class="grid grid-cols-[1fr_1fr_96px] gap-2">
			<label class="flex min-w-0 flex-col gap-1">
				<span class={label}>Spec</span>
				<Input bind:value={text.spec} placeholder="docs/…" onblur={() => commit("spec")} />
			</label>
			<label class="flex min-w-0 flex-col gap-1">
				<span class={label}>Plan</span>
				<Input bind:value={text.plan} placeholder="docs/…" onblur={() => commit("plan")} />
			</label>
			<label class="flex min-w-0 flex-col gap-1">
				<span class={label}>PR</span>
				<Input bind:value={text.pr} placeholder="#" inputmode="numeric" onblur={commitPr} />
			</label>
		</div>

		{#if !c.parent_id}
			<div class="flex flex-col gap-1">
				<span class={label}>Needs</span>
				<div class="flex flex-wrap items-center gap-1">
					{#each c.needs ?? [] as need (need)}
						<span
							class={cn(
								"flex items-center gap-1 rounded-sm bg-layer-2 py-0.5 pr-1 pl-2 text-caption",
								shippedTop(need) ? "text-text-muted line-through" : "text-warning"
							)}
						>
							{titleOf(need)}
							<button
								type="button"
								aria-label="Stop waiting on {titleOf(need)}"
								class="rounded-xs p-0.5 hover:bg-layer-3"
								onclick={() => save({ needs: (c.needs ?? []).filter((n) => n !== need) })}
							>
								<Icon name="x" class="size-3" />
							</button>
						</span>
					{/each}
					{#if needOptions.length}
						<Select.Root
							type="single"
							value=""
							onValueChange={(v) => v && save({ needs: [...(c.needs ?? []), v] })}
						>
							<Select.Trigger
								class="h-7 bg-layer-2 text-caption hover:bg-layer-3"
								aria-label="Add a card this waits on"
							>
								<Icon name="plus" class="size-3" />Waits on…
							</Select.Trigger>
							<Select.Content>
								{#each needOptions as option (option._id)}
									<Select.Item value={option._id} label={option.title} />
								{/each}
							</Select.Content>
						</Select.Root>
					{/if}
				</div>
			</div>
		{/if}

		<div class="flex flex-col gap-1">
			<span class={label}>
				Inside{#if counts && counts.total}<span class="tabular-nums">
						· {counts.done}/{counts.total} done</span
					>{/if}
			</span>
			<InsideList {board} {drag} parent={c} items={children} {onOpen} />
		</div>

		<label class="flex flex-col gap-1">
			<span class={label}>Notes</span>
			<Textarea
				bind:value={text.notes}
				placeholder="Files, decisions, what done looks like"
				class="field-sizing-content min-h-32"
				onblur={() => commit("notes")}
			/>
		</label>
	</div>
{/snippet}

{#if layout.isDesktop}
	<Sheet.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
		<Sheet.Content side="right" class="gap-0 pt-4">
			{#if card}
				<Sheet.Title class="sr-only">{card.title}</Sheet.Title>
				{@render body(card)}
			{/if}
		</Sheet.Content>
	</Sheet.Root>
{:else}
	<Drawer.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
		<Drawer.Content class="h-[85dvh] pb-[env(safe-area-inset-bottom)]">
			{#if card}
				<Drawer.Title class="sr-only">{card.title}</Drawer.Title>
				<div class="pt-4"></div>
				{@render body(card)}
			{/if}
		</Drawer.Content>
	</Drawer.Root>
{/if}
