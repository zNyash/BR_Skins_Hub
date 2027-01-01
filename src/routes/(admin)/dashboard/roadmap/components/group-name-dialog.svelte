<script lang="ts">
	import { untrack } from "svelte";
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
	// Untracked: a board reload while it's open mustn't replace the name being typed.
	$effect(() => {
		const naming = drag.naming;
		if (naming) name = untrack(() => titleOf(naming.target));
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
			<Dialog.Title>{t("dashboard.roadmap.new_feature")}</Dialog.Title>
			<Dialog.Description>
				{#if drag.naming}
					{t("dashboard.roadmap.ship_together", {
						first: titleOf(drag.naming.target),
						second: titleOf(drag.naming.dragged)
					})}
				{/if}
			</Dialog.Description>
		</Dialog.Header>
		<form class="flex flex-col gap-4" onsubmit={create}>
			<Input
				bind:value={name}
				aria-label={t("dashboard.roadmap.feature_name")}
				placeholder={t("dashboard.roadmap.feature_name")}
			/>
			<Dialog.Footer>
				<Button type="button" variant="ghost" onclick={() => (drag.naming = null)}
					>{t("common.cancel")}</Button
				>
				<Button type="submit">{t("dashboard.roadmap.group_them")}</Button>
			</Dialog.Footer>
		</form>
	</Dialog.Content>
</Dialog.Root>
