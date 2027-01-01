<script lang="ts" module>
	import { columnGlide } from "$lib/hooks/column-glide";
	import { trackNearScreen } from "$lib/hooks/near-screen.svelte";
	import { useShowMore } from "$lib/hooks/show-more.svelte";

	// Rows further than this from the screen are only a name, so resizing the window stays smooth.
	const NEAR_PX = 400;
	// Drawn at first, and added per Load more. Fills the first screen of a big window, in whole rows
	// of 2 or 3. The first ones are always full, before the browser can say what's near.
	const ROWS_STEP = 36;
	const nearRows = trackNearScreen(NEAR_PX);
</script>

<script lang="ts">
	import { intlLocale } from "$lib/i18n/core";
	import { fmtNumber, locale, t } from "$lib/i18n/t.svelte";
	import PlayerBadge from "$comp/player-badge.svelte";
	import { sortedBadges } from "$lib/badges";
	import { playerPath } from "$lib/paths";
	import { PUBLIC_PLAYER_LIST, useListQuery } from "$lib/hooks/list-query.svelte";
	import { useUrlQuery } from "$lib/page-url.svelte";
	import { publicPlayers } from "$lib/kept-list.svelte";
	import { CARD_IDS, CARD_INFO, presentCards } from "$lib/setup/setup";
	import { Icon } from "@brskins/ui/icon";
	import PageMeta from "$comp/page-meta.svelte";
	import { page } from "$app/state";
	import { PLAYERS_DESCRIPTION, staticMeta } from "$lib/meta";
	import Avatar from "$comp/avatar.svelte";
	import { ListRow } from "@brskins/ui/list-row";
	import { Button } from "@brskins/ui/primitives/button";
	import { fallbackHue } from "$lib/avatar-fallback";
	import SearchEmpty from "$comp/search/search-empty.svelte";
	import SearchToolbar from "$comp/search/search-toolbar.svelte";
	import { RelativeTime } from "@brskins/ui/relative-time";
	import { recentlyActive } from "./recently-active";
	import { useEntrance } from "$lib/entrance.svelte";
	import { onMount, untrack } from "svelte";
	import ShowControl from "./show-control.svelte";
	import SortControl from "./sort-control.svelte";
	import { setKeyToken } from "$lib/search/edit";
	import { deviceLine, parseShow, showFromQuery, type Show } from "./show-device";

	let { data } = $props();

	const all = $derived(publicPlayers.latest(data.players));
	const q = useUrlQuery();
	const players = useListQuery(() => all, PUBLIC_PLAYER_LIST, q);
	const shown = useShowMore(
		() => players.results,
		() => [q.value],
		ROWS_STEP
	);
	const active = $derived(recentlyActive(all));
	// Words or filters; a sort alone only reorders the list, so Recently active stays.
	const searching = $derived(
		players.parsed.text.trim() !== "" || players.parsed.filters.length > 0
	);
	// The cards come in by rows: Recently active as the first, the list's rows after it.
	const enter = useEntrance(() => q.value);

	// What each row spells out. The visitor's pick is kept in this browser; it's read after mount,
	// while the rows are still coming in. A has:setup:<device> search switches it for as long as the
	// filter is there, without saving; picking during it wins, and removing it goes back to the pick.
	const SHOW_KEY = "players-show";
	let saved = $state<Show>("setup");
	let show = $state<Show>("setup");
	const asked = $derived(showFromQuery(q.value));
	onMount(() => {
		saved = parseShow(localStorage.getItem(SHOW_KEY));
		show = asked ?? saved;
	});
	$effect(() => {
		const next = asked;
		show = next ?? untrack(() => saved);
	});
	/** The sort: word for a pick; null for the default, which needs none. */
	function sortToken(key: string, dir: "asc" | "desc", defaultDir: "asc" | "desc") {
		if (dir !== defaultDir) return `sort:${key}-${dir}`;
		if (key === PUBLIC_PLAYER_LIST.defaultSort) return null;
		return `sort:${key}`;
	}

	// Sort writes the same sort: word typing would, so links and Back keep working.
	function pickSort(key: string, dir: "asc" | "desc") {
		const sort = PUBLIC_PLAYER_LIST.sorts.find((s) => s.key === key);
		if (!sort) return;
		q.value = setKeyToken(q.value, "sort", sortToken(key, dir, sort.dir));
	}

	function pickShow(next: Show) {
		saved = show = next;
		localStorage.setItem(SHOW_KEY, next);
	}
</script>

<PageMeta
	meta={staticMeta("public.nav.players", PLAYERS_DESCRIPTION, page.url, t, "summary_large_image")}
/>
<!-- overflow-x-clip: cards gliding in from the right edge would flash a sideways scrollbar. -->
<main class="main overflow-x-clip">
	<section class="section">
		<h1 class="pb-2 text-page-title text-text">
			{t("public.nav.players")}
			<span class="font-normal text-text-muted tabular-nums">{fmtNumber(all.length)}</span>
		</h1>
		<!-- Who edited their page lately. Hidden while searching, so results start at the top. No
		     data-morph here: only the list rows morph into the profile. The cards stretch to fill the
		     row and scroll sideways once they'd go under 112 px. -->
		{#if active.length > 0 && !searching}
			<section aria-labelledby="recently-active" class="flex flex-col gap-2">
				<h2 id="recently-active" class="text-label text-text-muted">
					{t("public.players.recently_active")}
				</h2>
				<ul
					class="-m-1 grid enter-rows auto-cols-[minmax(7rem,1fr)] grid-flow-col gap-2 overflow-x-auto overflow-y-hidden p-1 [scrollbar-width:thin]"
					data-enter={enter.on ? "" : undefined}
				>
					{#each active as player (player._id)}
						<li class="min-w-0">
							<a
								href={playerPath(player.osu_id)}
								class="flex h-full flex-col items-center gap-2 rounded-lg bg-layer-1 p-3 text-center transition-colors duration-fast hover:bg-layer-2 hover:ring-2 hover:ring-player-ring focus-visible:outline-2 focus-visible:outline-accent-color"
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
			total={all.length}
			fieldClass="pointer-fine:h-9"
		>
			{#snippet countLead()}
				<SortControl
					sorts={PUBLIC_PLAYER_LIST.sorts}
					value={players.parsed.sort}
					onchange={pickSort}
				/>
			{/snippet}
			{#snippet countAction()}
				<ShowControl value={show} onchange={pickShow} />
			{/snippet}
		</SearchToolbar>
		{#if players.results.length === 0 && q.value.trim()}
			<SearchEmpty noun="players" query={q.value} onclear={() => (q.value = "")} />
		{/if}
		<div
			{@attach columnGlide}
			class="common-grid enter-rows"
			style:--row-offset={active.length > 0 && !searching ? 1 : 0}
			data-enter={enter.on ? "" : undefined}
		>
			{#each shown.shown as player, i (player._id)}
				<!-- data-morph: these turn into the profile header on click (see $lib/morph). -->
				<!-- Experiment: a ring in the player's own hue on hover, with no fade (cards above too). A card
				     with no cover, or one that failed to load, takes a dark tone of that hue. -->
				<ListRow
					{@attach nearRows.watch(player._id)}
					standIn={i < ROWS_STEP || nearRows.has(player._id) ? undefined : player.name}
					href={playerPath(player.osu_id)}
					class="hover:ring-2 hover:ring-player-ring data-no-cover:bg-[oklch(25%_0.05_var(--player-hue))] data-no-cover:hover:bg-[oklch(28%_0.06_var(--player-hue))]"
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
					<!-- Badges get their own line under the name, so a device line on the right never squeezes
					     the name itself. -->
					<p class="flex min-w-0 items-baseline gap-2">
						<span data-morph="name" class="truncate text-name text-text">{player.name}</span>
						{#if caption}
							<span class="shrink-0 text-caption text-text-muted">{caption}</span>
						{/if}
					</p>
					{#if player.staff || player.badges?.length}
						<span class="flex items-center gap-1">
							{#if player.staff}<PlayerBadge badge={{ staff: player.staff }} compact />{/if}
							{#each sortedBadges(player.badges) as badge (badge.id)}
								<PlayerBadge {badge} compact />
							{/each}
						</span>
					{/if}
					{#snippet trailing()}
						{@const filled = presentCards(player.setup)}
						{@const cards = CARD_IDS.filter((id) => filled.has(id))}
						{#snippet setupIcons()}
							<!-- Which setup cards the player filled, in the Setup tab's order; the one Show
							     picked stays lit. -->
							<span
								class="flex items-center gap-1"
								aria-label={t("public.players.setup_cards", {
									cards: cards.map((id) => t(CARD_INFO[id].title)).join(", ")
								})}
								role="img"
							>
								{#each cards as id (id)}
									<span
										title={t(CARD_INFO[id].title)}
										class={show !== "setup" && id !== show ? "opacity-40" : ""}
									>
										<Icon name={CARD_INFO[id].icon} class="size-3.5" />
									</span>
								{/each}
							</span>
						{/snippet}
						<div class="flex min-w-0 flex-col items-end gap-1">
							{#if show === "setup"}
								<span>{t("public.players.skin_count", { count: player.skin_count })}</span>
								{#if cards.length > 0}{@render setupIcons()}{/if}
							{:else}
								{@const line = deviceLine(player.setup, show)}
								{#if line}
									<span class="max-w-44 truncate text-text" title={line}>{line}</span>
								{:else}
									<span aria-label={t("public.players.no_device")}>—</span>
								{/if}
								<span class="flex items-center gap-1">
									{t("public.players.skin_count", { count: player.skin_count })}
									{#if cards.length > 0}
										<span aria-hidden="true">·</span>
										{@render setupIcons()}
									{/if}
								</span>
							{/if}
						</div>
					{/snippet}
				</ListRow>
			{/each}
		</div>
		{#if shown.remaining > 0}
			<Button variant="secondary" class="self-center" onclick={shown.more}>
				{t("public.load_more")}
				<span class="text-text-muted tabular-nums">
					{t("public.load_more_left", { count: shown.remaining })}
				</span>
			</Button>
		{/if}
	</section>
</main>
