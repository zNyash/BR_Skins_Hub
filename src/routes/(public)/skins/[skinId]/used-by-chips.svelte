<script lang="ts">
	import Avatar from "$comp/avatar.svelte";
	import { t } from "$lib/i18n/t.svelte";
	import { playerPath } from "$lib/paths";
	import { FIRST_FACES, faces } from "./skin-page";

	type Player = { _id: string; osu_id: number; name: string; hue?: number | null };

	// The page keys this on the skin, so another skin's page starts folded again.
	let { players }: { players: Player[] } = $props();

	let expanded = $state(false);
	const pile = $derived(faces(players, expanded));
</script>

<section aria-labelledby="used-by" class="flex flex-col gap-2">
	<div class="flex items-baseline justify-between gap-2">
		<h2 id="used-by" class="text-caption text-text-muted">
			{t("public.skin.used_by", { count: players.length })}
		</h2>
		{#if expanded}
			<button
				type="button"
				class="text-caption text-accent-color underline-offset-2 hover:underline"
				onclick={() => (expanded = false)}>{t("public.skin.show_less")}</button
			>
		{/if}
	</div>
	<div class="flex flex-wrap gap-1 text-caption">
		{#each pile.shown as player, i (player._id)}
			<a
				href={playerPath(player.osu_id)}
				class="inline-flex h-6 min-w-0 items-center gap-1 rounded-full bg-layer-2 pr-2 pl-0.5 font-medium text-text transition-colors duration-fast hover:bg-layer-3 focus-visible:outline-2 focus-visible:outline-accent-color {i >=
				FIRST_FACES
					? 'animate-face-in motion-reduce:animate-none'
					: ''}"
				style={i >= FIRST_FACES ? `animation-delay: ${(i - FIRST_FACES) * 12}ms` : undefined}
			>
				<Avatar
					osuId={player.osu_id}
					name={player.name}
					hue={player.hue}
					size="xs"
					round
					class="size-5 shrink-0 text-[9px]"
				/>
				<span class="truncate">{player.name}</span>
			</a>
		{/each}
		{#if pile.more > 0}
			<button
				type="button"
				aria-label={t("public.skin.more_players", { count: pile.more })}
				class="inline-flex h-6 items-center rounded-full bg-layer-2 px-2 font-medium text-text tabular-nums transition-colors duration-fast hover:bg-layer-3 focus-visible:outline-2 focus-visible:outline-accent-color"
				onclick={() => (expanded = true)}>+{pile.more}</button
			>
		{/if}
	</div>
</section>

<style>
	/* Chips added by "+N" pop in one after another. */
	:global(.animate-face-in) {
		animation: face-in 200ms ease-out backwards;
	}
	@keyframes face-in {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}
</style>
