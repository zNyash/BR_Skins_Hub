<script lang="ts">
	import { goto } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { locale, t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import Avatar from "$comp/avatar.svelte";
	import { Card } from "@brskins/ui/card";
	import { Icon } from "@brskins/ui/icon";
	import { LucideIcon, seedLucide } from "@brskins/ui/lucide-icon";
	import { getDashboardLayout } from "./context";
	import EmptyState from "./components/empty-state.svelte";
	import SignupsCard from "./components/signups-card.svelte";
	import { can } from "$convex/lib/roles";
	import { DASHBOARD_PLAYER_LIST, DASHBOARD_SKIN_LIST, skinCountByPlayer } from "./lists";
	import { PLAYER_CHIPS, SKIN_CHIPS, countMatches } from "./chips";
	import { recentlyEdited, timeAgo } from "./format";
	import PlayerCreatorDialog from "./dialogs/player-creator-dialog.svelte";
	import SkinCreatorDialog from "./dialogs/skin-creator-dialog.svelte";
	import { linkGroups } from "./setup-link-groups";
	import type { Card as RoadmapCard } from "$convex/lib/roadmap";

	// Each row opens its list with the matching chip on. "Has setup" isn't something to fix.
	const PLAYER_LABELS: Record<string, TKey> = {
		"no-skins": "dashboard.home.attention.no_skins",
		"no-setup": "dashboard.home.attention.no_setup",
		"not-synced": "dashboard.home.attention.not_synced"
	};
	const SKIN_LABELS: Record<string, TKey> = {
		"no-players": "dashboard.home.attention.no_players",
		"no-images": "dashboard.home.attention.no_images"
	};

	let { data } = $props();

	// The roadmap cards' own icons, sent with the page so they show without loading the whole set:
	// once now for the server render, again whenever the data reloads.
	// svelte-ignore state_referenced_locally
	if (data.roadmap) seedLucide(data.roadmap.icons);
	$effect(() => {
		if (data.roadmap) seedLucide(data.roadmap.icons);
	});

	function roadmapProgress(id: string) {
		const p = data.roadmap?.progress[id];
		if (!p?.total) return null;
		return p.parts
			? t("dashboard.roadmap.parts", { count: p.parts, done: p.done, total: p.total })
			: `${p.done}/${p.total}`;
	}

	// Keep the context object: isDesktop is a getter and must be read reactively.
	const layoutCtx = getDashboardLayout();

	let playerDialogOpen = $state(false);
	let skinDialogOpen = $state(false);

	// Typed devices waiting for a catalog link; the list itself is on the Setups to link page.
	const devicesToLink = $derived(
		linkGroups(data.players, data.devices, data.ignored_models).filter((g) => !g.ignored).length
	);

	const recent = $derived(recentlyEdited(data.players, data.skins, 6));

	const attention = $derived.by(() => {
		const skinCounts = skinCountByPlayer(data.skins);
		const ctx = { skinCounts, now: Date.now() };
		const rows = [
			...PLAYER_CHIPS.filter((c) => c.id in PLAYER_LABELS).map((c) => ({
				label: t(PLAYER_LABELS[c.id]),
				href: `${resolve("/dashboard/players")}?q=${encodeURIComponent(c.token)}`,
				count: countMatches(data.players, c.token, DASHBOARD_PLAYER_LIST, ctx)
			})),
			...SKIN_CHIPS.filter((c) => c.id in SKIN_LABELS).map((c) => ({
				label: t(SKIN_LABELS[c.id]),
				href: `${resolve("/dashboard/skins")}?q=${encodeURIComponent(c.token)}`,
				count: countMatches(data.skins, c.token, DASHBOARD_SKIN_LIST, undefined)
			}))
		];
		return rows.filter((r) => r.count > 0);
	});
</script>

<!-- Needs attention links are resolve() plus a ?q= query, which the rule can't follow. -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<h1 class="text-page-title">{t("dashboard.section.home")}</h1>

		{#if data.signups}
			<SignupsCard signups={data.signups} />
		{/if}

		{#if data.openReports > 0}
			<Card title={t("dashboard.reports.title")} icon="flag" level={2}>
				<a
					href={resolve("/dashboard/reports")}
					class="flex min-h-12 items-center justify-between gap-3 rounded-md bg-layer-2 p-3 text-body transition-colors duration-fast hover:bg-layer-3"
				>
					<span>{t("dashboard.home.reports_count", { count: data.openReports })}</span>
					<Icon name="chevron-right" class="size-4 text-text-muted" />
				</a>
			</Card>
		{/if}

		{#if can(data.user?.role, "content.edit")}
			<div class="grid grid-cols-2 gap-4">
				<button
					type="button"
					class="flex min-h-16 items-center gap-3 rounded-lg bg-accent-color p-4 text-left text-body-strong text-on-accent transition-[filter] duration-fast hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color"
					onclick={() => (playerDialogOpen = true)}
				>
					<Icon name="user-plus" />
					{t("dashboard.home.new_player")}
				</button>
				<button
					type="button"
					class="flex min-h-16 items-center gap-3 rounded-lg bg-layer-1 p-4 text-left text-body-strong transition-colors duration-fast hover:bg-layer-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color"
					onclick={() => (skinDialogOpen = true)}
				>
					<Icon name="plus" />
					{t("dashboard.home.new_skin")}
				</button>
			</div>

			<Card title={t("dashboard.home.recent")} icon="history" level={2}>
				{#if recent.length === 0}
					<EmptyState icon="history" title={t("dashboard.home.recent_empty")} />
				{:else}
					<ul class="flex flex-col gap-2">
						{#each recent as item (item.kind + item.doc._id)}
							<li>
								<a
									href={item.kind === "player"
										? resolve(`/dashboard/players/${item.doc._id}`)
										: resolve(`/dashboard/skins/${item.doc._id}`)}
									class="flex min-h-16 items-center gap-3 rounded-md bg-layer-2 p-3 transition-colors duration-fast hover:bg-layer-3"
								>
									{#if item.kind === "player"}
										<Avatar
											osuId={item.doc.osu_id}
											name={item.doc.name}
											hue={item.doc.hue}
											size="sm"
										/>
									{:else}
										<div class="h-10 w-16 shrink-0 overflow-hidden rounded-md bg-layer-3">
											{#if item.doc.preview_images[0]}
												<img
													src={item.doc.preview_images[0]}
													alt=""
													class="size-full object-cover"
												/>
											{/if}
										</div>
									{/if}
									<span class="min-w-0 flex-1 truncate text-body-strong">{item.doc.name}</span>
									<span class="shrink-0 text-caption text-text-muted">
										{item.kind === "player"
											? t("dashboard.home.kind_player")
											: t("dashboard.home.kind_skin")}
										{#if item.doc.updated_at !== undefined}
											· {timeAgo(item.doc.updated_at, Date.now(), locale(), t("common.just_now"))}
										{/if}
									</span>
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</Card>
		{/if}

		{#if data.pendingRequests > 0}
			<Card title={t("dashboard.home.skin_requests")} icon="inbox" level={2}>
				<a
					href={resolve("/dashboard/requests")}
					class="flex min-h-12 items-center justify-between gap-3 rounded-md bg-layer-2 p-3 text-body transition-colors duration-fast hover:bg-layer-3"
				>
					<span>{t("dashboard.home.skin_requests_count", { count: data.pendingRequests })}</span>
					<Icon name="chevron-right" class="size-4 text-text-muted" />
				</a>
			</Card>
		{/if}

		{#if devicesToLink > 0}
			<Card title={t("dashboard.home.to_link")} icon="link" level={2}>
				<a
					href={resolve("/dashboard/setups")}
					class="flex min-h-12 items-center justify-between gap-3 rounded-md bg-layer-2 p-3 text-body transition-colors duration-fast hover:bg-layer-3"
				>
					<span>{t("dashboard.home.setups_count", { count: devicesToLink })}</span>
					<Icon name="chevron-right" class="size-4 text-text-muted" />
				</a>
			</Card>
		{/if}

		<Card title={t("dashboard.home.attention")} icon="circle-alert" level={2}>
			{#if attention.length === 0}
				<EmptyState icon="circle-check" title={t("dashboard.home.all_good")} />
			{:else if layoutCtx.isDesktop}
				<ul class="flex flex-col gap-2">
					{#each attention as row (row.href)}
						<li>
							<a
								href={row.href}
								class="flex min-h-12 items-center justify-between gap-3 rounded-md bg-layer-2 p-3 text-body transition-colors duration-fast hover:bg-layer-3"
							>
								<span>{row.label}</span>
								<span class="text-body-strong text-accent-color tabular-nums">{row.count}</span>
							</a>
						</li>
					{/each}
				</ul>
			{:else}
				<ul class="-mx-4 no-scrollbar flex snap-x gap-3 overflow-x-auto px-4">
					{#each attention as row (row.href)}
						<li class="shrink-0 snap-start">
							<a
								href={row.href}
								class="flex min-h-24 w-40 flex-col justify-between gap-2 rounded-md bg-layer-2 p-3"
							>
								<span class="text-value-lg text-accent-color tabular-nums">{row.count}</span>
								<span class="text-caption text-text-muted">{row.label}</span>
							</a>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>

		{#if data.roadmap && (data.roadmap.now.length > 0 || data.roadmap.next.length > 0)}
			<Card title={t("dashboard.home.roadmap")} icon="map" level={2}>
				<div class="flex flex-col gap-4">
					{@render roadmapGroup(t("dashboard.home.roadmap_now"), data.roadmap.now)}
					{@render roadmapGroup(t("dashboard.home.roadmap_next"), data.roadmap.next)}
				</div>
			</Card>
		{/if}
	</div>
</div>

{#snippet roadmapGroup(label: string, cards: RoadmapCard[])}
	{#if cards.length > 0}
		<section class="flex flex-col gap-2" aria-label={label}>
			<span class="text-label text-text-muted">{label}</span>
			<ul class="flex flex-col gap-2">
				{#each cards as card (card._id)}
					{@const done = roadmapProgress(card._id)}
					<li>
						<a
							href="{resolve('/dashboard/roadmap')}?card={card._id}"
							class="flex min-h-12 items-center gap-3 rounded-md bg-layer-2 p-3 text-body transition-colors duration-fast hover:bg-layer-3"
						>
							{#if card.icon}
								<LucideIcon name={card.icon} class="size-4 shrink-0 text-text-muted" />
							{/if}
							<span class="min-w-0 flex-1 truncate">{card.title}</span>
							{#if done}
								<span class="shrink-0 text-caption text-text-muted tabular-nums">{done}</span>
							{/if}
						</a>
					</li>
				{/each}
			</ul>
		</section>
	{/if}
{/snippet}

<PlayerCreatorDialog
	bind:open={playerDialogOpen}
	onCreated={(id) => goto(resolve(`/dashboard/players/${id}`))}
/>
<SkinCreatorDialog
	bind:open={skinDialogOpen}
	onCreated={(id) => goto(resolve(`/dashboard/skins/${id}`))}
/>
