<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { Input } from "@brskins/ui/primitives/input";
	import type { BoardDrag } from "../board-drag.svelte";
	import type { RoadmapBoard } from "../board.svelte";

	let { board, drag }: { board: RoadmapBoard; drag: BoardDrag } = $props();

	let name = $state("");
	const titleOf = (id: string) => board.cards.find((c) => c._id === id)?.title ?? "";

	// Prefilled with the card it was dropped onto, the one that names the feature most often.
	$effect(() => {
		if (drag.naming) name = titleOf(drag.naming.target);
	});

	function create(event: SubmitEvent) {
		event.preventDefault();
		if (!drag.naming) return;
		const { dragged, target } = drag.naming;
		drag.naming = null;
		board.save({ kind: "group", dragged, target, title: name.trim(), tempId: crypto.randomUUID() });
	}
</script>

<Dialog.Root open={!!drag.naming} onOpenChange={(open) => !open && (drag.naming = null)}>
	<Dialog.Content closeLabel={t("common.close")}>
		<Dialog.Header>
			<Dialog.Title>New feature</Dialog.Title>
			<Dialog.Description>
				{#if drag.naming}
					"{titleOf(drag.naming.target)}" and "{titleOf(drag.naming.dragged)}" ship together.
				{/if}
			</Dialog.Description>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={create}>
			<Input bind:value={name} aria-label="Feature name" placeholder="Feature name" />
			<Dialog.Footer>
				<Button type="button" variant="ghost" onclick={() => (drag.naming = null)}>Cancel</Button>
				<Button type="submit">Group them</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
