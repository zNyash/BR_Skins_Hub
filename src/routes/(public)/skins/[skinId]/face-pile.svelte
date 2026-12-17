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
	<div class="flex flex-wrap gap-1">
		{#each pile.shown as player, i (player._id)}
			<a
				href={playerPath(player.osu_id)}
				title={player.name}
				aria-label={player.name}
				class="rounded-full transition-transform duration-fast hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent-color motion-reduce:transition-none {i >=
				FIRST_FACES
					? 'animate-face-in motion-reduce:animate-none'
					: ''}"
				style={i >= FIRST_FACES ? `animation-delay: ${(i - FIRST_FACES) * 12}ms` : undefined}
			>
				<Avatar
					osuId={player.osu_id}
					name={player.name}
					hue={player.hue}
					size="sm"
					round
					class="size-9 text-sm ring-2 ring-layer-1"
				/>
			</a>
		{/each}
		{#if pile.more > 0}
			<button
				type="button"
				aria-label={t("public.skin.more_players", { count: pile.more })}
				class="grid size-9 place-items-center rounded-full bg-layer-3 text-caption font-medium text-text transition-colors duration-fast hover:bg-layer-4 focus-visible:outline-2 focus-visible:outline-accent-color"
				onclick={() => (expanded = true)}>+{pile.more}</button
			>
		{/if}
	</div>
</section>

<style>
	/* Faces added by "+N" pop in one after another. */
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
