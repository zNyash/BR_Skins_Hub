<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import type { SkinWithPlayers } from "$lib/types";
	import { ListRow } from "@brskins/ui/list-row";
	import { timeAgo } from "../format";

	let { skin, href, current }: { skin: SkinWithPlayers; href: string; current: boolean } = $props();

	const players = $derived(skin.players.length);
	const images = $derived(skin.preview_images.length);
</script>

<ListRow {href} {current}>
	{#snippet leading()}
		<div class="h-10 w-16 shrink-0 overflow-hidden rounded-md bg-layer-3">
			{#if skin.preview_images[0]}
				<img src={skin.preview_images[0]} alt="" class="size-full object-cover" />
			{/if}
		</div>
	{/snippet}
	<div class="flex flex-col gap-1">
		<p class="truncate text-body-strong">{skin.name}</p>
		<p class="truncate text-caption text-text-muted">
			{t("dashboard.players_count", { count: players })} · {t("dashboard.images_count", {
				count: images
			})}
		</p>
	</div>
	{#snippet trailing()}
		{#if skin.updated_at !== undefined}
			{timeAgo(skin.updated_at, Date.now(), locale(), t("common.just_now"))}
		{/if}
	{/snippet}
</ListRow>
