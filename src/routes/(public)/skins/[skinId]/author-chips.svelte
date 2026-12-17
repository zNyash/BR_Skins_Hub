<script lang="ts">
	import type { AuthorPart } from "$convex/lib/authors";
	import Avatar from "$comp/avatar.svelte";
	import { t } from "$lib/i18n/t.svelte";
	import { playerPath } from "$lib/paths";
	import { authorChips } from "./skin-page";

	// Over the banner image: see-through chips, so the screenshot behind them shows through.
	let { parts }: { parts: AuthorPart[] } = $props();

	const chips = $derived(authorChips(parts));
</script>

{#if chips.length > 0}
	<p class="flex flex-wrap items-center gap-1 text-caption">
		<span class="text-text-muted">{t("public.skin.by_prefix")}</span>
		{#each chips as chip, i (i)}
			{#if chip.osu_id}
				<a
					href={playerPath(chip.osu_id)}
					class="inline-flex h-6 items-center gap-1 rounded-full bg-white/10 pr-2 pl-0.5 font-medium text-text backdrop-blur-sm transition-colors duration-fast hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-accent-color"
				>
					<Avatar osuId={chip.osu_id} name={chip.text} size="xs" round class="size-5 text-[9px]" />
					{chip.text}
				</a>
			{:else}
				<span
					class="inline-flex h-6 items-center rounded-full px-2 text-text-muted shadow-[inset_0_0_0_1px_rgb(255_255_255/0.16)]"
					>{chip.text}</span
				>
			{/if}
		{/each}
	</p>
{/if}
