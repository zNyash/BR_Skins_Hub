<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { t } from "$lib/i18n/t.svelte";
	import { request } from "$lib/api";
	import { SKIN_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import type { Skin } from "$lib/types";
	import { cn } from "@brskins/ui/utils";
	import { Badge } from "@brskins/ui/primitives/badge";
	import * as Dialog from "@brskins/ui/primitives/dialog";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";

	/** The player on their own page adds one of the site's skins; it goes at the end of their list. */
	let {
		open = $bindable(false),
		skins,
		osuId,
		ownedIds,
		onrequest
	}: {
		open: boolean;
		/** The site's live skins. */
		skins: Skin[];
		osuId: number;
		ownedIds: Set<string>;
		/** Opens the request form; without it the "make a request" line is left out. */
		onrequest?: () => void;
	} = $props();

	// The search lives only in the dialog (no URL), and picking a skin adds it instead of opening
	// its page, so the config drops `href`.
	const query = $state({ value: "" });
	const list = useListQuery(
		() => skins,
		{ ...SKIN_LIST, keys: ["name", "author"], href: undefined },
		query
	);

	let adding = $state<string | null>(null);

	function handleOpenChange(isOpen: boolean) {
		if (isOpen) query.value = "";
	}

	async function add(skin: Skin) {
		if (adding || ownedIds.has(skin._id)) return;
		adding = skin._id;
		try {
			await request("/api/me/skins", { method: "POST", body: { skin_id: skin._id } });
			await invalidate(`app:player:${osuId}`);
			toast.success(t("profile.add_skin.done", { name: skin.name }));
			open = false;
		} catch (err) {
			toast.error(err instanceof Error ? err.message : t("profile.add_skin.failed"));
		} finally {
			adding = null;
		}
	}
</script>

<Dialog.Root bind:open onOpenChange={handleOpenChange}>
	<Dialog.Content
		closeLabel={t("common.close")}
		class="flex h-[min(85vh,720px)] flex-col gap-4 bg-layer-1 sm:max-w-3xl"
	>
		<Dialog.Header>
			<Dialog.Title>{t("profile.add_skin.title")}</Dialog.Title>
		</Dialog.Header>

		<SearchToolbar
			fieldClass="bg-layer-2"
			{list}
			placeholder={t("profile.add_skin.search")}
			onPick={add}
		/>

		<div class="-mx-1 min-h-0 flex-1 overflow-y-auto p-1">
			{#if list.results.length === 0}
				<p class="py-12 text-center text-body text-text-muted">{t("profile.add_skin.none")}</p>
			{:else}
				<div class="grid grid-cols-2 gap-2 sm:grid-cols-4">
					{#each list.results as skin (skin._id)}
						{@const owned = ownedIds.has(skin._id)}
						<button
							type="button"
							class={cn(
								"relative flex flex-col overflow-hidden rounded-md bg-layer-2 text-left transition-colors duration-fast focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color disabled:cursor-not-allowed",
								!owned && "hover:bg-layer-3",
								adding === skin._id && "ring-2 ring-accent-color"
							)}
							disabled={owned || adding !== null}
							aria-label={owned ? undefined : t("profile.add_skin.pick", { name: skin.name })}
							onclick={() => add(skin)}
						>
							<img
								src={skin.preview_images[0]}
								alt=""
								class={cn("aspect-video w-full bg-layer-3 object-cover", owned && "opacity-40")}
							/>
							<span class={cn("flex flex-col p-2", owned && "opacity-50")}>
								<span class="truncate text-caption text-text">{skin.name}</span>
								{#if skin.author}
									<span class="truncate text-caption text-text-muted">{skin.author}</span>
								{/if}
							</span>
							{#if owned}
								<Badge variant="image" class="pointer-events-none absolute top-2 left-2"
									>{t("profile.add_skin.added")}</Badge
								>
							{/if}
						</button>
					{/each}
				</div>
			{/if}
		</div>

		{#if onrequest}
			<p class="text-center text-caption text-text-muted">
				{t("profile.add_skin.missing")}
				<button
					type="button"
					class="text-accent-color underline-offset-2 hover:underline"
					onclick={onrequest}>{t("profile.add_skin.request")}</button
				>
			</p>
		{/if}
	</Dialog.Content>
</Dialog.Root>
