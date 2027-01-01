<script lang="ts">
	import { resolve } from "$app/paths";
	import { fmtNumber, locale, t } from "$lib/i18n/t.svelte";
	import { cn } from "@brskins/ui/utils";
	import type { PlayerSkin } from "$lib/types";
	import { Icon } from "@brskins/ui/icon";
	import ImageCarousel from "$comp/skin/image-carousel.svelte";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { othersTitle, skinCardLine } from "../skin-card-meta";
	import SkinOptions from "./skin-options.svelte";

	/** A skin on a player's own page: their mod tags, Main badge, and the "⋯" options in Edit mode. */
	let {
		skin,
		player,
		editable,
		removable = false
	}: {
		skin: PlayerSkin;
		player: { _id: string; osu_id: number };
		/** Owner or admin with Edit on: shows the options button. */
		editable: boolean;
		/** The player on their own page: the options can take the skin off it. */
		removable?: boolean;
	} = $props();
</script>

<!-- data-morph: the image and name turn into the skin page's on click (see $lib/morph). -->
<article
	data-morph-skin={skin._id}
	class="group/card relative flex flex-col overflow-clip rounded-lg bg-layer-1 transition-colors duration-fast hover:bg-layer-2 has-[a:focus-visible]:bg-layer-2 has-[a:focus-visible]:ring-2 has-[a:focus-visible]:ring-accent-color"
>
	<!-- The rounded corners reach the image, so its morph snapshot has them too. -->
	<div class="relative radius-t-inherit">
		<div
			data-morph="skin-image"
			class={cn("radius-t-inherit", skin.hidden && "brightness-60 grayscale")}
		>
			<ImageCarousel {skin} />
		</div>
		{#if skin.mods.length > 0}
			<!-- Opaque light tags with a dark edge, so they read over any screenshot. -->
			<span class="pointer-events-none absolute top-2 left-2 flex gap-1">
				{#each skin.mods as mod (mod)}
					<span
						class="mod-tag rounded-sm px-1 font-mono text-[11px] leading-5 font-bold tracking-wide"
						>{mod}</span
					>
				{/each}
			</span>
		{/if}
		{#if skin.hidden}
			<Badge
				variant="image"
				title={t("public.profile.skin_hidden")}
				class="pointer-events-none absolute right-2 bottom-3"
			>
				<Icon name="eye-off" />
			</Badge>
		{/if}
		{#if editable}
			<div class="absolute top-2 right-2 z-20">
				<SkinOptions {skin} {player} {removable} />
			</div>
		{/if}
	</div>

	<!-- The title link stretches over this whole area, so the card is one target below the image. -->
	<div class={cn("relative flex flex-col gap-1 p-2", skin.hidden && "opacity-60")}>
		<div class="flex items-start gap-2">
			<a
				href={resolve("/(public)/skins/[skinId]", { skinId: skin._id })}
				data-morph="skin-name"
				class="min-w-0 flex-1 truncate outline-none after:absolute after:inset-0"
			>
				{skin.name}
			</a>
			{#if skin.main}
				<Badge class="h-5 shrink-0 rounded-sm"
					><Icon name="star" />{t("public.profile.skin_main")}</Badge
				>
			{/if}
		</div>
		<div class="flex items-center gap-3 text-caption text-text-muted">
			<span class="min-w-0 flex-1 truncate">{skinCardLine(skin, locale())}</span>
			{#if skin.others.length > 0}
				<span
					class="relative z-10 flex shrink-0 items-center gap-1 tabular-nums"
					title={othersTitle(
						skin.others.map((p) => p.name),
						t
					)}
				>
					<Icon name="users" class="size-4" />+{skin.others.length}
					<span class="sr-only">
						{t("public.profile.skin_others", { count: skin.others.length })}
					</span>
				</span>
			{/if}
			<span class="flex shrink-0 items-center gap-1 tabular-nums">
				<Icon name="arrow-down-to-line" class="size-4" />
				{fmtNumber(skin.download_count)}
				<span class="sr-only">{t("public.skin.downloads_suffix")}</span>
			</span>
		</div>
	</div>
</article>

<style>
	.mod-tag {
		background: var(--text);
		color: var(--surface);
		box-shadow:
			0 0 0 1px oklch(0 0 0 / 0.5),
			0 1px 3px oklch(0 0 0 / 0.6);
	}
</style>
