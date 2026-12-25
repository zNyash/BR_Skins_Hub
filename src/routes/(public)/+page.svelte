<script lang="ts">
	import { intlLocale } from "$lib/i18n/core";
	import { fmtNumber, locale, t } from "$lib/i18n/t.svelte";
	import PlayerBadge from "$comp/player-badge.svelte";
	import { sortedBadges } from "$lib/badges";
	import { playerPath } from "$lib/paths";
	import { PUBLIC_PLAYER_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import { CARD_IDS, CARD_INFO, presentCards } from "$lib/setup/setup";
	import { Icon } from "@brskins/ui/icon";
	import PageMeta from "$comp/page-meta.svelte";
	import { page } from "$app/state";
	import { PLAYERS_DESCRIPTION, staticMeta } from "$lib/meta";
	import Avatar from "$comp/avatar.svelte";
	import { ListRow } from "@brskins/ui/list-row";
	import { fallbackHue } from "$lib/avatar-fallback";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { RelativeTime } from "@brskins/ui/relative-time";
	import { recentlyActive } from "./recently-active";
	import { useEntrance } from "$lib/entrance.svelte";

	let { data } = $props();

	const q = useUrlQuery();
	const players = useListQuery(() => data.players, PUBLIC_PLAYER_LIST, q);
	const active = $derived(recentlyActive(data.players));
	// The cards come in by rows: Recently active as the first, the list's rows after it.
	const enter = useEntrance(() => q.value);
</script>

<PageMeta
	meta={staticMeta("public.nav.players", PLAYERS_DESCRIPTION, page.url, t, "summary_large_image")}
/>
<main class="main">
	<section class="section">
		<h1 class="pb-2 text-page-title text-text">
			{t("public.nav.players")}
			<span class="font-normal text-text-muted tabular-nums">{fmtNumber(data.players.length)}</span>
		</h1>
		<!-- Who edited their page lately. Hidden while searching, so results start at the top. No
		     data-morph here: only the list rows morph into the profile. -->
		{#if active.length > 0 && !q.value.trim()}
			<section aria-labelledby="recently-active" class="flex flex-col gap-2">
				<h2 id="recently-active" class="text-label text-text-muted">
					{t("public.players.recently_active")}
				</h2>
				<ul
					class="-m-1 flex enter-rows gap-2 overflow-x-auto overflow-y-hidden p-1 [scrollbar-width:thin]"
					data-enter={enter.on ? "" : undefined}
				>
					{#each active as player (player._id)}
						<li class="shrink-0">
							<a
								href={playerPath(player.osu_id)}
								class="flex w-28 flex-col items-center gap-2 rounded-lg bg-layer-1 p-3 text-center transition-colors duration-fast hover:bg-layer-2 hover:ring-2 hover:ring-[oklch(70%_0.12_var(--player-hue))] focus-visible:outline-2 focus-visible:outline-accent-color"
								style="--player-hue: {fallbackHue(player.hue)}"
							>
								<Avatar
									size="md"
									osuId={player.osu_id}
									name={player.name}
									hue={player.hue}
									avatarUrl={player.avatar_url}
								/>
								<span class="w-full truncate text-body-strong text-text">{player.name}</span>
								<RelativeTime
									timestamp={player.edited_at}
									locale={intlLocale(locale())}
									justNowLabel={t("common.just_now")}
									class="text-caption text-text-muted"
								/>
							</a>
						</li>
					{/each}
				</ul>
			</section>
		{/if}
		<SearchToolbar
			list={players}
			placeholder={t("public.players.search_placeholder")}
			total={data.players.length}
		/>
		{#if players.results.length === 0 && q.value.trim()}
			<SearchEmpty noun="players" query={q.value} onclear={() => (q.value = "")} />
		{/if}
		<div
			class="common-grid enter-rows"
			style:--row-offset={active.length > 0 && !q.value.trim() ? 1 : 0}
			data-enter={enter.on ? "" : undefined}
		>
			{#each players.results as player, i (player._id)}
				<!-- data-morph: these turn into the profile header on click (see $lib/morph). -->
				<!-- Experiment: a ring in the player's own hue on hover, with no fade (cards above too). A card
				     with no cover, or one that failed to load, takes a dark tone of that hue. -->
				<ListRow
					href={playerPath(player.osu_id)}
					class="hover:ring-2 hover:ring-[oklch(70%_0.12_var(--player-hue))] data-no-cover:bg-[oklch(25%_0.05_var(--player-hue))] data-no-cover:hover:bg-[oklch(28%_0.06_var(--player-hue))]"
					style="--player-hue: {fallbackHue(player.hue)}; --i: {i}"
					backgroundImage={player.cover_url}
					backgroundProps={{ "data-morph": "cover" }}
					data-morph-player={player.osu_id}
				>
					{#snippet leading()}
						<div data-morph="avatar" class="shrink-0">
							<Avatar
								size="sm"
								osuId={player.osu_id}
								name={player.name}
								hue={player.hue}
								avatarUrl={player.avatar_url}
							/>
						</div>
					{/snippet}
					{@const caption = players.caption(player)}
					<p class="flex min-w-0 items-baseline gap-2">
						<span data-morph="name" class="truncate text-name text-text">{player.name}</span>
						{#if player.staff || player.badges?.length}
							<span class="flex shrink-0 items-center gap-1 self-center">
								{#if player.staff}<PlayerBadge badge={{ staff: player.staff }} compact />{/if}
								{#each sortedBadges(player.badges) as badge (badge.id)}
									<PlayerBadge {badge} compact />
								{/each}
							</span>
						{/if}
						{#if caption}
							<span class="shrink-0 text-caption text-text-muted">{caption}</span>
						{/if}
					</p>
					{#snippet trailing()}
						{@const filled = presentCards(player.setup)}
						{@const cards = CARD_IDS.filter((id) => filled.has(id))}
						<div class="flex flex-col items-end gap-1">
							<span>{t("public.players.skin_count", { count: player.skin_count })}</span>
							{#if cards.length > 0}
								<!-- Which setup cards the player filled, in the Setup tab's order. -->
								<span
									class="flex items-center gap-1"
									aria-label={t("public.players.setup_cards", {
										cards: cards.map((id) => t(CARD_INFO[id].title)).join(", ")
									})}
									role="img"
								>
									{#each cards as id (id)}
										<span title={t(CARD_INFO[id].title)}>
											<Icon name={CARD_INFO[id].icon} class="size-3.5" />
										</span>
									{/each}
								</span>
							{/if}
						</div>
					{/snippet}
				</ListRow>
			{/each}
		</div>
	</section>
</main>
