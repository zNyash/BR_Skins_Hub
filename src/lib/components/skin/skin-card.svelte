<script lang="ts">
	import { resolve } from "$app/paths";
	import { fmtNumber, t } from "$lib/i18n/t.svelte";
	import type { Skin } from "$lib/types";
	import { cn } from "@brskins/ui/utils";
	import Avatar from "$comp/avatar.svelte";
	import { Icon } from "@brskins/ui/icon";
	import ImageCarousel from "$comp/skin/image-carousel.svelte";
	import { AvatarGroup } from "@brskins/ui/primitives/avatar";
	import { Badge } from "@brskins/ui/primitives/badge";

	type CardPlayer = { osu_id: number; name: string };

	let {
		skin,
		players = [],
		hidden = false,
		style
	}: {
		skin: Skin;
		/** Who uses the skin, shown as "used by" avatars. Left empty on a player's own page. */
		players?: CardPlayer[];
		/** The player hid this skin from their page; shown dimmed when revealed. */
		hidden?: boolean;
		/** For the grid's entrance (--i, see enter-rows in layout.css). */
		style?: string;
	} = $props();

	const MAX_AVATARS = 3;
	const shownPlayers = $derived(players.slice(0, MAX_AVATARS));
	function usedByLine(): string {
		if (players.length === 0) return "";
		if (players.length === 1) return players[0].name;
		return `${players[0].name} +${players.length - 1}`;
	}
	const usedBy = $derived(usedByLine());
</script>

<!-- data-morph: the image and name turn into the skin page's on click (see $lib/morph). -->
<article
	{style}
	data-morph-skin={skin._id}
	class="group/card relative flex flex-col overflow-clip rounded-lg bg-layer-1 transition-colors duration-fast hover:bg-layer-2 has-[a:focus-visible]:bg-layer-2 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent-color"
>
	<!-- The rounded corners reach the image, so its morph snapshot has them too. -->
	<div data-morph="skin-image" class={cn("radius-t-inherit", hidden && "brightness-60 grayscale")}>
		<ImageCarousel {skin} />
	</div>

	{#if hidden}
		<Badge
			variant="image"
			title={t("public.skin.hidden_by_player")}
			class="pointer-events-none absolute top-2 right-2"
		>
			<Icon name="eye-off" />
		</Badge>
	{/if}

	<!-- The title link stretches over this whole area, so the card is one target below the image. -->
	<div class={cn("relative flex flex-1 flex-col gap-2 p-2", hidden && "opacity-60")}>
		<a
			href={resolve("/(public)/skins/[skinId]", { skinId: skin._id })}
			data-morph="skin-name"
			class="line-clamp-2 outline-none after:absolute after:inset-0"
		>
			{skin.name}
		</a>

		<div class="mt-auto flex items-center gap-2 text-caption text-text-muted">
			{#if shownPlayers.length > 0}
				<AvatarGroup
					class="-space-x-1.5 *:data-[slot=avatar]:ring-layer-1 group-hover/card:*:data-[slot=avatar]:ring-layer-2"
				>
					{#each shownPlayers as player (player.osu_id)}
						<Avatar osuId={player.osu_id} name={player.name} size="xs" />
					{/each}
				</AvatarGroup>
				<span class="min-w-0 truncate">
					<span class="sr-only">{t("public.skin.used_by_prefix")}</span>
					{usedBy}
				</span>
			{/if}

			<!-- A list full of zeros reads as nobody using the site. -->
			{#if skin.download_count > 0}
				<span class="ml-auto flex shrink-0 items-center gap-1 tabular-nums">
					<Icon name="arrow-down-to-line" class="size-4" />
					{fmtNumber(skin.download_count)}
					<span class="sr-only">{t("public.skin.downloads_suffix")}</span>
				</span>
			{/if}
		</div>
	</div>
</article>
