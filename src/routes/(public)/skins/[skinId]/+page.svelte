<script lang="ts">
	import { fmtNumber, locale, t } from "$lib/i18n/t.svelte";
	import { intlLocale } from "$lib/i18n/core";
	import StaffMenu from "$comp/staff-menu.svelte";
	import { can } from "$convex/lib/roles";
	import { resolve } from "$app/paths";
	import { playerPath } from "$lib/paths";
	import { formatDay } from "@brskins/ui/dates";
	import { useCopyLink } from "$lib/hooks/copy-link.svelte";
	import { RelativeTime } from "@brskins/ui/relative-time";
	import Avatar from "$comp/avatar.svelte";
	import { Icon } from "@brskins/ui/icon";
	import ImageCarousel from "$comp/skin/image-carousel.svelte";
	import ImageViewer from "$comp/skin/image-viewer.svelte";
	import PageMeta from "$comp/page-meta.svelte";
	import { skinMeta } from "$lib/meta";
	import { page } from "$app/state";
	import { ListRow } from "@brskins/ui/list-row";
	import { Button } from "@brskins/ui/primitives/button";
	import { formatBytes } from "$lib/bytes";
	import DownloadButton from "./download-button.svelte";

	let { data } = $props();

	const clipboard = useCopyLink();

	// Closed again when another skin's page reuses this component (back/forward).
	let viewerOpen = $derived.by(() => (data.skin._id, false));
	let viewerIndex = $derived.by(() => (data.skin._id, 0));
	let viewerOpener = $state<HTMLElement | null>(null);
	let carousel = $state<ImageCarousel>();

	// Counted here as well as on the server, so the click shows up without a reload.
	// Both reset when another skin's page reuses this component.
	let extraDownloads = $derived.by(() => (data.skin._id, 0));
	// Bumped on each click to restart the arrow's drop animation.
	let drops = $derived.by(() => (data.skin._id, 0));
	const downloads = $derived(data.skin.download_count + extraDownloads);
	const playerCount = $derived(data.skin.players.length);

	function handleDownload() {
		extraDownloads++;
		drops++;
		fetch(resolve("/api/skins/[id]/download", { id: data.skin._id }), {
			method: "POST"
		});
	}
</script>

<!-- One download button, on the page and in the image viewer, so both count the same way. -->
{#snippet downloadButton(className = "")}
	<DownloadButton
		sources={data.skin.sources}
		onDownload={handleDownload}
		{drops}
		class={className}
	/>
{/snippet}

<PageMeta meta={skinMeta(data.skin, page.url, t)} />
<main class="main">
	<div class="section lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
		<div class="group relative overflow-hidden rounded-lg">
			{#if can(data.user?.role, "reports.file")}
				<StaffMenu
					target={{ type: "skin", id: data.skin._id, name: data.skin.name }}
					dashboardHref={can(data.user?.role, "content.edit")
						? resolve(`/dashboard/skins/${data.skin._id}`)
						: undefined}
				/>
			{/if}
			<ImageCarousel
				bind:this={carousel}
				skin={data.skin}
				linked={false}
				sizes="(min-width: 1024px) 900px, 100vw"
				eager
				onopen={(i, slide) => {
					viewerIndex = i;
					viewerOpener = slide;
					viewerOpen = true;
				}}
			/>
		</div>

		<!-- Info panel: beside the preview on wide screens, under it on narrow ones. -->
		<aside class="flex flex-col gap-4 rounded-lg bg-layer-1 p-4">
			<div class="flex flex-col gap-1">
				<h1 class="text-page-title text-balance text-text">{data.skin.name}</h1>
				{#if data.skin.author}
					<p class="text-caption text-text-muted">
						{t("public.skin.by_prefix")}
						{#each data.skin.author_parts as part, i (i)}
							{#if part.osu_id}
								<a
									href={resolve("/(public)/player/[osuId]", { osuId: String(part.osu_id) })}
									class="text-text underline-offset-4 hover:underline">{part.text}</a
								>
							{:else}
								{part.text}
							{/if}
						{/each}
					</p>
				{/if}
			</div>

			<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-caption">
				<dt class="text-text-muted">{t("public.skin.downloads_label")}</dt>
				<dd class="text-text tabular-nums">{fmtNumber(downloads)}</dd>
				<dt class="text-text-muted">{t("public.skin.added")}</dt>
				<dd class="text-text">
					<RelativeTime
						locale={intlLocale(locale())}
						justNowLabel={t("common.just_now")}
						timestamp={data.skin._creationTime}
						title={formatDay(data.skin._creationTime, intlLocale(locale()))}
					/>
				</dd>
			</dl>

			<div class="flex gap-2">
				{@render downloadButton("flex-1")}
				<Button
					variant="secondary"
					size="icon"
					aria-label={t("public.skin.copy_link")}
					onclick={() => clipboard.copy(`${window.location.origin}/skins/${data.skin._id}`)}
					class={clipboard.copied ? "bg-success/20 text-success hover:bg-success/20" : ""}
				>
					<Icon name={clipboard.copied ? "check" : "link"} class="size-4" />
				</Button>
			</div>
			{#if data.skin.extras}
				{@const extras = data.skin.extras}
				<Button
					variant="secondary"
					href={extras.url}
					target={extras.inPlace ? undefined : "_blank"}
				>
					<Icon name="package" class="size-4" />
					{t("public.skin.extras")}
					{#if extras.size}
						<span class="font-normal tabular-nums opacity-80">· {formatBytes(extras.size)}</span>
					{/if}
				</Button>
			{/if}

			<section aria-labelledby="used-by" class="flex flex-col gap-2">
				<h2 id="used-by" class="text-caption text-text-muted">
					{playerCount === 0
						? t("public.skin.no_players")
						: t("public.skin.used_by", { count: playerCount })}
				</h2>
				{#if playerCount > 0}
					<div class="flex flex-col gap-1">
						{#each data.skin.players as player (player._id)}
							<ListRow
								href={playerPath(player.osu_id)}
								class="rounded-md bg-layer-2 hover:bg-layer-3"
							>
								{#snippet leading()}
									<Avatar size="sm" osuId={player.osu_id} name={player.name} hue={player.hue} />
								{/snippet}
								<p class="truncate text-name text-text">{player.name}</p>
							</ListRow>
						{/each}
					</div>
				{/if}
			</section>
		</aside>
	</div>
</main>

<ImageViewer
	bind:open={viewerOpen}
	bind:index={viewerIndex}
	skin={{ ...data.skin, author: data.skin.author_parts.map((part) => part.text).join("") }}
	download={downloadButton}
	opener={viewerOpener}
	onclose={(i) => carousel?.show(i)}
/>
