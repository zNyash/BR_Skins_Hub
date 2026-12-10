<script lang="ts">
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { cn } from "@brskins/ui/utils";
	import { progress, type Card, type Stage } from "$convex/lib/roadmap";
	import { menuChoices } from "../menu";
	import type { BoardDrag } from "../board-drag.svelte";
	import type { RoadmapBoard } from "../board.svelte";

	const STAGE_LABEL: Record<Stage, string> = {
		ideas: "Ideas",
		backlog: "Backlog",
		planning: "Planning",
		building: "Building",
		shipped: "Shipped"
	};
	const entry = "max-w-64 truncate";

	let {
		board,
		drag,
		card,
		class: className
	}: { board: RoadmapBoard; drag: BoardDrag; card: Card; class?: string } = $props();

	const open = $derived(drag.menuFor === card._id);
	// Worked out when the menu opens, not for every card on every change.
	const choices = $derived(open ? menuChoices(board.cards, card._id) : null);
	const titleOf = (id: string) => board.cards.find((c) => c._id === id)?.title ?? "";
	const hasChildren = $derived(board.cards.some((c) => c.parent_id === card._id));

	function moveTo(stage: Stage) {
		const column = board.cards.filter((c) => !c.parent_id && c.stage === stage);
		const rank = column.length ? Math.max(...column.map((c) => c.rank)) + 1 : 0;
		board.save({ kind: "move", id: card._id, parent_id: null, stage, rank });
	}

	function toggleNeed(id: string, on: boolean) {
		const needs = card.needs ?? [];
		board.save({
			kind: "update",
			id: card._id,
			patch: { needs: on ? [...needs, id] : needs.filter((n) => n !== id) }
		});
	}

	async function remove() {
		const inside = progress(board.cards, card._id).total + progress(board.cards, card._id).parts;
		if (inside) {
			const ok = await askConfirm({
				title: `Delete ${card.title} and its ${inside} cards?`,
				description: "This can't be undone. To keep the cards, ungroup it first.",
				confirmLabel: "Delete",
				destructive: true
			});
			if (!ok) return;
		}
		board.save({ kind: "remove", id: card._id });
	}
</script>

<DropdownMenu.Root {open} onOpenChange={(next) => (drag.menuFor = next ? card._id : null)}>
	<DropdownMenu.Trigger
		aria-label="Actions for {card.title}"
		class={cn(
			"grid size-7 place-items-center rounded-sm text-text-muted hover:bg-layer-4 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color data-[state=open]:bg-layer-4",
			className
		)}
		onclick={(e) => e.stopPropagation()}
	>
		<Icon name="ellipsis" class="size-4" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-56">
		{#if choices}
			<DropdownMenu.Sub>
				<DropdownMenu.SubTrigger
					><Icon name="arrow-right" class="size-4" />Move to</DropdownMenu.SubTrigger
				>
				<DropdownMenu.SubContent>
					{#each choices.stages as stage (stage)}
						<DropdownMenu.Item onSelect={() => moveTo(stage)}
							>{STAGE_LABEL[stage]}</DropdownMenu.Item
						>
					{/each}
				</DropdownMenu.SubContent>
			</DropdownMenu.Sub>
			{#if choices.addTo.length}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger
						><Icon name="layers" class="size-4" />Add to feature</DropdownMenu.SubTrigger
					>
					<DropdownMenu.SubContent class="max-h-80 overflow-y-auto">
						{#each choices.addTo as target (target)}
							<DropdownMenu.Item
								onSelect={() =>
									board.save({
										kind: "group",
										dragged: card._id,
										target,
										tempId: crypto.randomUUID()
									})}
							>
								<span class={entry}>{titleOf(target)}</span>
							</DropdownMenu.Item>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/if}
			{#if choices.groupWith.length}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger
						><Icon name="combine" class="size-4" />Group with</DropdownMenu.SubTrigger
					>
					<DropdownMenu.SubContent class="max-h-80 overflow-y-auto">
						{#each choices.groupWith as target (target)}
							<DropdownMenu.Item onSelect={() => (drag.naming = { dragged: card._id, target })}>
								<span class={entry}>{titleOf(target)}</span>
							</DropdownMenu.Item>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/if}
			{#if choices.needs.length}
				<DropdownMenu.Sub>
					<DropdownMenu.SubTrigger
						><Icon name="hourglass" class="size-4" />Waits on</DropdownMenu.SubTrigger
					>
					<DropdownMenu.SubContent class="max-h-80 overflow-y-auto">
						{#each choices.needs as need (need)}
							<DropdownMenu.CheckboxItem
								checked={card.needs?.includes(need) ?? false}
								onCheckedChange={(on) => toggleNeed(need, on)}
								closeOnSelect={false}
							>
								<span class={entry}>{titleOf(need)}</span>
							</DropdownMenu.CheckboxItem>
						{/each}
					</DropdownMenu.SubContent>
				</DropdownMenu.Sub>
			{/if}
			{#if hasChildren}
				<DropdownMenu.CheckboxItem
					checked={!!card.show_inside}
					onCheckedChange={(on) =>
						board.save({ kind: "update", id: card._id, patch: { show_inside: on } })}
				>
					Show inside on the card
				</DropdownMenu.CheckboxItem>
			{/if}
			<DropdownMenu.Separator />
			{#if choices.canUngroup}
				<DropdownMenu.Item onSelect={() => board.save({ kind: "ungroup", id: card._id })}>
					<Icon name="ungroup" class="size-4" />Ungroup
				</DropdownMenu.Item>
			{/if}
			<DropdownMenu.Item variant="destructive" onSelect={remove}>
				<Icon name="trash" class="size-4" />Delete
			</DropdownMenu.Item>
		{/if}
	</DropdownMenu.Content>
</DropdownMenu.Root>
