<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import type { Doc } from "$convex/_generated/dataModel";
	import Avatar from "$comp/avatar.svelte";
	import { ListRow } from "@brskins/ui/list-row";
	import { setupFilled } from "../lists";
	import { timeAgo } from "../format";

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
		caption?: string;
	} = $props();

	const filled = $derived(setupFilled(player));
</script>

<ListRow {href} {current}>
	{#snippet leading()}
		<Avatar
			osuId={player.osu_id}
			name={player.name}
			hue={player.hue}
			avatarUrl={player.avatar_url}
			size="sm"
		/>
	{/snippet}
	<p class="flex min-w-0 items-baseline gap-2">
		<span class="truncate text-body-strong">{player.name}</span>
		{#if caption}
			<span class="shrink-0 text-caption text-text-muted">{caption}</span>
		{/if}
		{#if player.disabled_at !== undefined}
			<span class="shrink-0 rounded-sm bg-layer-3 px-1 text-caption text-text-muted">
				{t("dashboard.players.page_hidden")}
			</span>
		{/if}
	</p>
	{#snippet trailing()}
		<div class="flex flex-col items-end gap-1">
			<div class="flex items-center gap-2">
				<span>{t("public.players.skin_count", { count: skinCount })}</span>
				<span
					class="flex gap-1"
					role="img"
					aria-label={t("dashboard.players.setup_dots", { filled })}
				>
					{#each { length: 6 }, i (i)}
						<span class="size-2 rounded-full {i < filled ? 'bg-accent-color' : 'bg-layer-4'}"
						></span>
					{/each}
				</span>
			</div>
			{#if player.updated_at !== undefined}
				<span>{timeAgo(player.updated_at, Date.now(), locale(), t("common.just_now"))}</span>
			{/if}
		</div>
	{/snippet}
</ListRow>
