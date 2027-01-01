<script lang="ts">
	import { STAGE_LABELS } from "../stage-labels";
	import { intlLocale } from "$lib/i18n/core";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { onDestroy, onMount, untrack } from "svelte";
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
	import IconPicker from "./icon-picker.svelte";
	import InsideList from "./inside-list.svelte";
	import type { BoardDrag } from "../board-drag.svelte";
	import type { CardPatch, RoadmapBoard, TextField } from "../board.svelte";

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

	// --- Text fields ---
	// They keep what's being typed and save when they lose focus, or when the drawer moves to
	// another card or closes (a removed field never fires blur). A change made elsewhere (the CLI,
	// another device) replaces every field that isn't being edited, so a blur can't write it back.
	// A field whose save failed keeps the typed text, and the next blur tries it again.
	let text = $state({ title: "", summary: "", notes: "", spec: "", plan: "", pr: "" });
	let focused = $state<TextField | null>(null);
	let loadedFor: string | null = null;

	const stored = (c: Card): typeof text => ({
		title: c.title,
		summary: c.summary ?? "",
		notes: c.notes ?? "",
		spec: c.spec ?? "",
		plan: c.plan ?? "",
		pr: c.pr ? String(c.pr) : ""
	});

	/** What the fields hold that the stored card doesn't. */
	function edits(c: Card): CardPatch {
		const patch: CardPatch = {};
		const title = text.title.trim();
		if (title && title !== c.title) patch.title = title;
		for (const key of ["summary", "notes", "spec", "plan"] as const) {
			const value = text[key].trim();
			if (value !== (c[key] ?? "")) patch[key] = value || null;
		}
		const pr = Number(text.pr.replace(/\D/g, "")) || null;
		if (pr !== (c.pr ?? null)) patch.pr = pr;
		return patch;
	}

	function flush(id: string) {
		// A new card's reload swaps its id while the drawer may still hold unsaved text.
		const c = board.card(id);
		if (!c) return;
		const patch = edits(c);
		if (Object.keys(patch).length) board.save({ kind: "update", id: c._id, patch });
	}

	$effect.pre(() => {
		const next = card;
		untrack(() => {
			if (loadedFor && loadedFor !== next?._id) flush(loadedFor);
			if (!next) {
				loadedFor = null;
				return;
			}
			const fresh = stored({ ...next, ...board.unsavedText(next._id) } as Card);
			if (next._id !== loadedFor) {
				loadedFor = next._id;
				text = fresh;
				return;
			}
			for (const key of Object.keys(fresh) as TextField[]) {
				if (key !== focused) text[key] = fresh[key];
			}
		});
	});

	onDestroy(() => loadedFor && flush(loadedFor));

	function save(patch: CardPatch) {
		if (card) board.save({ kind: "update", id: card._id, patch });
	}

	/** Focus and blur handlers for a text field: blur saves what changed. */
	const field = (key: TextField) => ({
		onfocus: () => (focused = key),
		oninput: () => card && board.dropUnsaved(card._id, key),
		onblur: () => {
			focused = null;
			if (!card) return;
			if (key === "title" && !text.title.trim()) text.title = card.title;
			flush(card._id);
		}
	});

	function setStage(stage: Stage) {
		if (!card || card.parent_id || stage === card.stage) return;
		const column = board.cards.filter((c) => !c.parent_id && c.stage === stage);
		const rank = column.length ? Math.max(...column.map((c) => c.rank)) + 1 : 0;
		board.save({ kind: "move", id: card._id, parent_id: null, stage, rank });
	}

	const titleOf = (needId: string) =>
		board.cards.find((c) => c._id === needId)?.title ?? t("dashboard.roadmap.deleted_card");
	const shippedTop = (needId: string) => {
		const need = board.cards.find((c) => c._id === needId);
		return need ? topOf(board.cards, needId).stage === "shipped" : true;
	};

	onMount(() => (mounted = true));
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
					<Icon name="chevron-left" class="size-4" />{t("dashboard.roadmap.inside_of", {
						title: parent.title
					})}
				</button>
			{:else}
				<Select.Root
					type="single"
					value={c.stage}
					disabled={board.readOnly}
					onValueChange={(v) => setStage(v as Stage)}
				>
					<Select.Trigger
						class="h-8 bg-layer-2 hover:bg-layer-3"
						aria-label={t("dashboard.roadmap.stage")}
					>
						{t(STAGE_LABELS[c.stage])}
					</Select.Trigger>
					<Select.Content>
						{#each STAGES as stage (stage)}
							<Select.Item value={stage} label={t(STAGE_LABELS[stage])} />
						{/each}
					</Select.Content>
				</Select.Root>
			{/if}
			<Select.Root
				type="single"
				value={c.size ?? ""}
				disabled={board.readOnly}
				onValueChange={(v) => save({ size: (v || null) as Size | null })}
			>
				<Select.Trigger
					class="h-8 bg-layer-2 hover:bg-layer-3"
					aria-label={t("dashboard.roadmap.size")}
				>
					{c.size
						? t("dashboard.roadmap.size_value", { size: c.size })
						: t("dashboard.roadmap.no_size")}
				</Select.Trigger>
				<Select.Content>
					<Select.Item value="" label={t("dashboard.roadmap.no_size")} />
					{#each SIZES as size (size)}
						<Select.Item value={size} label={size} />
					{/each}
				</Select.Content>
			</Select.Root>
			<span class="tabular-nums">
				{#if c.created_at}{t("dashboard.roadmap.added", {
						date: formatDay(c.created_at, intlLocale(locale()))
					})}{/if}
				{#if c.shipped_at}
					{t("dashboard.roadmap.shipped_on", {
						date: formatDay(c.shipped_at, intlLocale(locale()))
					})}{/if}
			</span>
		</div>

		<div class="flex items-start gap-2">
			<IconPicker icon={c.icon} disabled={board.readOnly} onPick={(icon) => save({ icon })} />
			<textarea
				bind:value={text.title}
				rows="1"
				readonly={board.readOnly}
				aria-label={t("dashboard.roadmap.card_title")}
				class="field-sizing-content resize-none rounded-md bg-transparent px-2 py-1 text-section-title outline-none hover:bg-layer-2 focus:bg-layer-2"
				{...field("title")}
				onkeydown={(e) => e.key === "Enter" && (e.preventDefault(), e.currentTarget.blur())}
			></textarea>
		</div>

		<label class="flex flex-col gap-1">
			<span class={label}>{t("dashboard.roadmap.summary")}</span>
			<Textarea
				bind:value={text.summary}
				rows={2}
				readonly={board.readOnly}
				placeholder={t("dashboard.roadmap.summary_placeholder")}
				class="field-sizing-content min-h-16 bg-layer-2"
				{...field("summary")}
			/>
		</label>

		<div class="grid grid-cols-[1fr_1fr_96px] gap-2">
			<label class="flex min-w-0 flex-col gap-1">
				<span class={label}>{t("dashboard.roadmap.spec")}</span>
				<Input
					class="bg-layer-2"
					bind:value={text.spec}
					placeholder="docs/…"
					readonly={board.readOnly}
					{...field("spec")}
				/>
			</label>
			<label class="flex min-w-0 flex-col gap-1">
				<span class={label}>{t("dashboard.roadmap.plan")}</span>
				<Input
					class="bg-layer-2"
					bind:value={text.plan}
					placeholder="docs/…"
					readonly={board.readOnly}
					{...field("plan")}
				/>
			</label>
			<label class="flex min-w-0 flex-col gap-1">
				<span class={label}>{t("dashboard.roadmap.pr")}</span>
				<Input
					class="bg-layer-2"
					bind:value={text.pr}
					placeholder="#"
					inputmode="numeric"
					readonly={board.readOnly}
					{...field("pr")}
				/>
			</label>
		</div>

		{#if !c.parent_id}
			<div class="flex flex-col gap-1">
				<span class={label}>{t("dashboard.roadmap.needs_label")}</span>
				<div class="flex flex-wrap items-center gap-1">
					{#each c.needs ?? [] as need (need)}
						<span
							class={cn(
								"flex items-center gap-1 rounded-sm bg-layer-2 py-0.5 pr-1 pl-2 text-caption",
								shippedTop(need) ? "text-text-muted line-through" : "text-warning"
							)}
						>
							{titleOf(need)}
							{#if !board.readOnly}
								<button
									type="button"
									aria-label={t("dashboard.roadmap.stop_waiting", { title: titleOf(need) })}
									class="rounded-xs p-0.5 hover:bg-layer-3"
									onclick={() => save({ needs: (c.needs ?? []).filter((n) => n !== need) })}
								>
									<Icon name="x" class="size-3" />
								</button>
							{/if}
						</span>
					{/each}
					{#if needOptions.length && !board.readOnly}
						<Select.Root
							type="single"
							value=""
							onValueChange={(v) => v && save({ needs: [...(c.needs ?? []), v] })}
						>
							<Select.Trigger
								class="h-7 bg-layer-2 text-caption hover:bg-layer-3"
								aria-label={t("dashboard.roadmap.add_need")}
							>
								<Icon name="plus" class="size-3" />{t("dashboard.roadmap.waits_on_menu")}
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
				{t("dashboard.roadmap.inside")}{#if counts && counts.total}<span class="tabular-nums">
						{t("dashboard.roadmap.done_count", { done: counts.done, total: counts.total })}</span
					>{/if}
			</span>
			<InsideList {board} {drag} parent={c} items={children} {onOpen} />
		</div>

		<label class="flex flex-col gap-1">
			<span class={label}>{t("dashboard.roadmap.notes")}</span>
			<Textarea
				bind:value={text.notes}
				readonly={board.readOnly}
				placeholder={t("dashboard.roadmap.notes_placeholder")}
				class="field-sizing-content min-h-32 bg-layer-2"
				{...field("notes")}
			/>
		</label>
	</div>
{/snippet}

{#if layout.isDesktop}
	<Sheet.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
		<Sheet.Content closeLabel={t("common.close")} side="right" class="gap-0 pt-4">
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
