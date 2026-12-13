<script lang="ts">
	import { intlLocale } from "$lib/i18n/core";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { SvelteSet } from "svelte/reactivity";
	import type { Id } from "$convex/_generated/dataModel";
	import { SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { cn, formatDate } from "@brskins/ui/utils";
	import type { SkinWithPlayers } from "$lib/types";
	import { Icon } from "@brskins/ui/icon";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { Badge } from "@brskins/ui/primitives/badge";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import * as Tooltip from "@brskins/ui/primitives/tooltip";

	type Props = {
		allSkins: SkinWithPlayers[];
		assignedIds: Id<"skins">[];
		playerName: string;
		onAssign: (skinIds: Id<"skins">[]) => void;
	};

	let { allSkins, assignedIds, playerName, onAssign }: Props = $props();

	let open = $state(false);
	let hideAssigned = $state(true);
	let onlyUnused = $state(false);
	const selected = new SvelteSet<Id<"skins">>();

	// The search lives only in the dialog (no URL), and picking a suggested skin shouldn't open its
	// page, so the config drops `href` (no Items group).
	const query = $state({ value: "" });
	const skins = useListQuery(() => allSkins, { ...SKIN_LIST, href: undefined }, query);

	const assignedSet = $derived(new Set(assignedIds));
	const visibleSkins = $derived(
		skins.results.filter((skin) => {
			if (hideAssigned && assignedSet.has(skin._id)) return false;
			if (onlyUnused && skin.players.length > 0) return false;
			return true;
		})
	);

	function handleOpenChange(isOpen: boolean) {
		if (isOpen) {
			selected.clear();
			query.value = "";
		}
	}

	function toggle(skinId: Id<"skins">) {
		if (assignedSet.has(skinId)) return;
		if (selected.has(skinId)) selected.delete(skinId);
		else selected.add(skinId);
	}

	function confirm() {
		onAssign([...selected]);
		open = false;
	}
</script>

<Dialog.Root bind:open onOpenChange={handleOpenChange}>
	<Dialog.Trigger>
		{#snippet child({ props })}
			<Button {...props} type="button" variant="secondary" size="sm" class="h-11 min-[900px]:h-8">
				<Icon name="plus" />
				{t("dashboard.assign.skins")}
			</Button>
		{/snippet}
	</Dialog.Trigger>

	<Dialog.Content
		closeLabel={t("common.close")}
		class="flex max-h-[85vh] flex-col gap-3 bg-layer-1 sm:max-w-3xl"
	>
		<Dialog.Header>
			<Dialog.Title
				>{playerName
					? t("dashboard.assign.skins_title", { name: playerName })
					: t("dashboard.assign.skins_title_unnamed")}</Dialog.Title
			>
		</Dialog.Header>

		<SearchToolbar list={skins} placeholder={t("dashboard.assign.search_skins")} />

		<div class="flex gap-2">
			{@render chip(
				t("dashboard.assign.hide_assigned"),
				hideAssigned,
				() => (hideAssigned = !hideAssigned)
			)}
			{@render chip(t("dashboard.assign.unused"), onlyUnused, () => (onlyUnused = !onlyUnused))}
		</div>

		<Tooltip.Provider delayDuration={150}>
			<div class="-mx-1 min-h-0 flex-1 overflow-y-auto px-1 py-1">
				{#if visibleSkins.length === 0}
					<p class="py-10 text-center text-body text-text-muted">
						{t("dashboard.assign.no_skins")}
					</p>
				{:else}
					<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
						{#each visibleSkins as skin (skin._id)}
							{@const isAssigned = assignedSet.has(skin._id)}
							{@const isSelected = selected.has(skin._id)}
							<div
								class={cn(
									"relative overflow-hidden rounded-md bg-layer-2 transition-colors duration-fast",
									isSelected && "bg-layer-3 ring-2 ring-accent-color",
									!isAssigned && !isSelected && "hover:bg-layer-3"
								)}
							>
								<button
									type="button"
									class="flex w-full flex-col text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color disabled:cursor-not-allowed"
									disabled={isAssigned}
									aria-pressed={isSelected}
									onclick={() => toggle(skin._id)}
								>
									<img
										src={skin.preview_images[0]}
										alt=""
										class={cn("aspect-video w-full object-cover", isAssigned && "opacity-40")}
									/>
									<p class={cn("truncate p-2 text-caption", isAssigned && "opacity-50")}>
										{skin.name}
									</p>
								</button>

								<span
									class={cn(
										"pointer-events-none absolute top-2 left-2 grid size-4 place-items-center rounded-sm border border-text/60 bg-overlay",
										isSelected && "border-accent-color bg-accent-color text-on-accent"
									)}
								>
									{#if isSelected}<Icon name="check" class="size-3" />{/if}
								</span>

								{#if isAssigned}
									<Badge variant="image" class="pointer-events-none absolute bottom-10 left-2"
										>{t("dashboard.assign.assigned")}</Badge
									>
								{/if}

								<Tooltip.Root>
									<Tooltip.Trigger
										type="button"
										class="absolute top-2 right-2 grid size-6 place-items-center rounded-full bg-overlay text-text transition-colors duration-fast hover:bg-layer-4 focus-visible:outline-2 focus-visible:outline-accent-color"
									>
										<Icon name="info" class="size-4" />
									</Tooltip.Trigger>
									<Tooltip.Content
										side="right"
										class="grid w-56 grid-cols-2 items-start gap-x-2 gap-y-1 bg-layer-2 p-2 text-caption text-text shadow-float"
										arrowClasses="bg-layer-2 fill-layer-2"
									>
										<p class="col-span-2 text-center text-label">{skin.name}</p>
										{@render infoRow(t("dashboard.author"), skin.author ?? t("dashboard.unknown"))}
										{@render infoRow(
											t("dashboard.assign.players_row"),
											String(skin.players.length)
										)}
										{#if skin.players.length > 0}
											<p class="col-span-2 text-center text-text-muted">
												{skin.players
													.slice(0, 3)
													.map((p) => p.name)
													.join(", ")}{skin.players.length > 3 ? ", …" : ""}
											</p>
										{/if}
										{@render infoRow(
											t("dashboard.assign.uploaded"),
											formatDate(skin._creationTime, intlLocale(locale()))
										)}
										{@render infoRow(
											t("dashboard.assign.updated"),
											formatDate(skin.updated_at ?? skin._creationTime, intlLocale(locale()))
										)}
									</Tooltip.Content>
								</Tooltip.Root>
							</div>
						{/each}
					</div>
				{/if}
			</div>
		</Tooltip.Provider>

		<Dialog.Footer class="flex-row items-center justify-between sm:justify-between">
			<span class="text-caption text-text-muted">
				{t("dashboard.assign.selected", { count: selected.size })}
				{#if selected.size > 0}
					·
					<button type="button" class="underline" onclick={() => selected.clear()}
						>{t("dashboard.assign.clear")}</button
					>
				{/if}
			</span>
			<div class="flex gap-2">
				<Dialog.Close>
					{#snippet child({ props })}
						<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
					{/snippet}
				</Dialog.Close>
				<Button type="button" disabled={selected.size === 0} onclick={confirm}>
					{selected.size
						? t("dashboard.assign.skins_n", { count: selected.size })
						: t("dashboard.assign.skins")}
				</Button>
			</div>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>

{#snippet chip(label: string, active: boolean, onclick: () => void)}
	<button
		type="button"
		aria-pressed={active}
		{onclick}
		class={cn(
			"flex h-11 items-center rounded-md px-2 text-caption transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-accent-color min-[900px]:h-7",
			active
				? "bg-layer-3 text-text"
				: "bg-layer-2 text-text-muted hover:bg-layer-3 hover:text-text"
		)}
	>
		{label}
	</button>
{/snippet}

{#snippet infoRow(label: string, value: string)}
	<span class="text-right text-text-muted">{label}</span>
	<span class="truncate text-left">{value}</span>
{/snippet}
