<script lang="ts">
	import type { Doc } from "$convex/_generated/dataModel";
	import Avatar from "$comp/avatar.svelte";
	import ListRow from "$comp/list-row.svelte";
	import { setupFilled, timeAgo } from "../derive";

	let {
		player,
		href,
		skinCount,
		current,
		caption
	}: {
		player: Doc<"players">;
		href: string;
		skinCount: number;
		current: boolean;
		/** Why the search matched, e.g. "aka OldNick". */
		caption?: string;
	} = $props();

	const filled = $derived(setupFilled(player));
</script>

<ListRow {href} {current}>
	{#snippet leading()}
		<Avatar osuId={player.osu_id} size="sm" />
	{/snippet}
	<p class="flex min-w-0 items-baseline gap-2">
		<span class="truncate text-body-strong">{player.name}</span>
		{#if caption}
			<span class="shrink-0 text-caption text-text-muted">{caption}</span>
		{/if}
	</p>
	{#snippet trailing()}
		<div class="flex flex-col items-end gap-1">
			<div class="flex items-center gap-2">
				<span>{skinCount} {skinCount === 1 ? "skin" : "skins"}</span>
				<span class="flex gap-1" role="img" aria-label="Setup {filled}/6">
					{#each { length: 6 }, i (i)}
						<span class="size-2 rounded-full {i < filled ? 'bg-accent-color' : 'bg-layer-4'}"
						></span>
					{/each}
				</span>
			</div>
			{#if player.updated_at !== undefined}
				<span>{timeAgo(player.updated_at, Date.now())}</span>
			{/if}
		</div>
	{/snippet}
</ListRow>
