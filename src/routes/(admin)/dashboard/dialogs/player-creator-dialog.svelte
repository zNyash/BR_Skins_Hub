<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { untrack } from "svelte";
	import { toast } from "svelte-sonner";
	import type { Doc, Id } from "$convex/_generated/dataModel";
	import { request } from "$lib/api";
	import { parseOsuId } from "$lib/osu";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import { Input } from "@brskins/ui/primitives/input";
	import DialogCancel from "$comp/dialog-cancel.svelte";
	import { reloadDashboard } from "../kept-lists.svelte";

	type Props = {
		open: boolean;
		onCreated: (playerId: Id<"players">) => void;
	};

	let { open = $bindable(), onCreated }: Props = $props();

	let input = $state("");
	let isCreating = $state(false);

	const osuId = $derived(parseOsuId(input));

	async function handleSubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!osuId || isCreating) return;

		isCreating = true;

		try {
			const { player, created } = await request<{ player: Doc<"players">; created: boolean }>(
				"/api/players",
				{ method: "POST", body: { osu_id: osuId } }
			);

			// Reload the player list first, so the editor can find the new player.
			await reloadDashboard();
			if (created) toast.success(t("dashboard.new_player.created", { name: player.name }));
			else toast.info(t("dashboard.new_player.exists", { name: player.name }));

			open = false;
			onCreated(player._id);
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			isCreating = false;
		}
	}

	// Each opening starts fresh, whether from a trigger or from a bound `open`.
	$effect.pre(() => {
		if (open) untrack(() => (input = ""));
	});
</script>

<Dialog.Root bind:open>
	<Dialog.Content closeLabel={t("common.close")} class="bg-layer-1 sm:max-w-sm">
		<Dialog.Header>
			<Dialog.Title>{t("dashboard.new_player.title")}</Dialog.Title>
			<Dialog.Description>
				{t("dashboard.new_player.text")}
			</Dialog.Description>
		</Dialog.Header>

		<form id="player-creator-form" class="flex flex-col gap-2" onsubmit={handleSubmit}>
			<label for="create_osu_id" class="text-label">{t("dashboard.new_player.label")}</label>
			<Input
				id="create_osu_id"
				class="bg-layer-2"
				placeholder={t("dashboard.new_player.placeholder")}
				autocomplete="off"
				bind:value={input}
			/>
			{#if input && !osuId}
				<p class="text-caption text-text-muted">
					{t("dashboard.new_player.invalid")}
				</p>
			{/if}
		</form>

		<Dialog.Footer>
			<DialogCancel />
			<Button form="player-creator-form" type="submit" disabled={!osuId || isCreating}>
				{#if isCreating}
					<Icon name="loader-circle" class="animate-spin" />
					{t("dashboard.new_player.fetching")}
				{:else}
					<Icon name="user-plus" />
					{t("dashboard.create")}
				{/if}
			</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
