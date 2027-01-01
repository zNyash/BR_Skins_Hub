<script lang="ts">
	import { fmtNumber, locale, t } from "$lib/i18n/t.svelte";
	import { intlLocale } from "$lib/i18n/core";
	import ReportMenu from "$comp/report-menu.svelte";
	import { can } from "$convex/lib/roles";
	import { resolve } from "$app/paths";
	import { formatDay } from "@brskins/ui/dates";
	import { useCopyLink } from "$lib/hooks/copy-link.svelte";
	import { RelativeTime } from "@brskins/ui/relative-time";
	import { Icon } from "@brskins/ui/icon";
	import ImageViewer from "$comp/skin/image-viewer.svelte";
	import PageMeta from "$comp/page-meta.svelte";
	import { skinMeta } from "$lib/meta";
	import { page } from "$app/state";
	import { Button } from "@brskins/ui/primitives/button";
	import { formatBytes } from "$lib/bytes";
	import { dev } from "$app/environment";
	import { optimizedSrcset } from "$lib/images";
	import { aspectRatio, placeholderUrl } from "$lib/thumbhash";
	import SkinCard from "$comp/skin/skin-card.svelte";
	import { useEntrance } from "$lib/entrance.svelte";
	import DownloadButton from "./download-button.svelte";
	import AuthorChips from "./author-chips.svelte";
	import UsedByChips from "./used-by-chips.svelte";
	import ScreenshotGrid from "./screenshot-grid.svelte";
	import { bannerImage } from "./skin-page";

	let { data } = $props();

	const clipboard = useCopyLink();

	// What the visitor did here starts over when another skin's page reuses this component
	// (back/forward). Read through this, a reload of the same skin's data keeps it.
	const skinId = $derived(data.skin._id);
	let viewerOpen = $derived.by(() => (void skinId, false));
	let viewerIndex = $derived.by(() => (void skinId, 0));
	let viewerOpener = $state<HTMLElement | null>(null);
	let grid = $state<ScreenshotGrid>();
	let bannerButton = $state<HTMLElement | null>(null);

	const banner = $derived(bannerImage(data.skin.preview_images));
	const bannerPlaceholder = $derived(
		banner === null ? undefined : placeholderUrl(data.skin.preview_hashes?.[banner])
	);
	// The optimizer couldn't serve the banner (say, over the month's limit): use the original.
	let bannerFailed = $derived.by(() => (void skinId, false));
	// The box takes the image's shape, but never gets taller than 16:9: a taller picture sits
	// centred in it instead of pushing the page down.
	const bannerRatio = $derived(
		Math.max(16 / 9, banner === null ? 16 / 9 : aspectRatio(data.skin.preview_hashes?.[banner]))
	);
	// "More from these players" comes in by rows, like the skins list.
	const enter = useEntrance();

	function openViewer(index: number, opener: HTMLElement) {
		viewerIndex = index;
		viewerOpener = opener;
		viewerOpen = true;
	}

	// The count with this visitor's click, once the server counts it (once an hour per visitor), so
	// it shows without a reload. A reloaded count may or may not have it yet: the higher one shows.
	let ownCount = $derived.by(() => (void skinId, 0));
	// Bumped on each click to restart the arrow's drop animation.
	let drops = $derived.by(() => (void skinId, 0));
	const downloads = $derived(Math.max(data.skin.download_count, ownCount));
	const playerCount = $derived(data.skin.players.length);

	async function handleDownload() {
		drops++;
		const id = skinId;
		try {
			const res = await fetch(resolve("/api/skins/[id]/download", { id }), { method: "POST" });
			if (!res.ok) return;
			const { counted }: { counted: boolean } = await res.json();
			// The visitor may have moved to another skin meanwhile.
			if (counted && skinId === id) ownCount = downloads + 1;
		} catch {
			// Only the count is lost; the download itself doesn't go through here.
		}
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
	<div class="section flex flex-col gap-4">
		<!-- The main image whole beside the panel; one column below lg, image first. The data-morph
		     parts are where a skin card's image and name land (see $lib/morph). -->
		<div
			data-morph-skin={data.skin._id}
			class="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(18rem,1fr)] lg:items-start"
		>
			{#if banner !== null}
				{@const image = data.skin.preview_images[banner]}
				<button
					bind:this={bannerButton}
					type="button"
					data-morph="skin-image"
					aria-label={t("public.carousel.view_full", { n: banner + 1 })}
					class="w-full cursor-zoom-in overflow-hidden rounded-lg bg-layer-1 focus-visible:outline-2 focus-visible:outline-accent-color"
					style="aspect-ratio: {bannerRatio}"
					onclick={(e) => openViewer(banner, e.currentTarget)}
				>
					<img
						src={image}
						srcset={bannerFailed ? undefined : optimizedSrcset(image, !dev)}
						sizes="(min-width: 1024px) 680px, 100vw"
						loading="eager"
						decoding="async"
						alt=""
						onerror={() => (bannerFailed = true)}
						style={bannerPlaceholder ? `background-image: url("${bannerPlaceholder}")` : undefined}
						class="size-full bg-contain bg-center bg-no-repeat object-contain"
					/>
				</button>
			{/if}

			<aside
				class="flex flex-col gap-4 rounded-lg bg-layer-1 p-4 {banner === null
					? 'lg:col-span-2'
					: ''}"
			>
				<div class="flex flex-col gap-2">
					<div class="flex items-start justify-between gap-2">
						<h1
							data-morph="skin-name"
							class="min-w-0 text-page-title text-balance break-words text-text"
						>
							{data.skin.name}
						</h1>
						{#if data.user}
							<ReportMenu
								inline
								target={{ type: "skin", id: data.skin._id, name: data.skin.name }}
								dashboardHref={can(data.user?.role, "content.edit")
									? resolve(`/dashboard/skins/${data.skin._id}`)
									: undefined}
							/>
						{/if}
					</div>
					{#if data.skin.author}
						<AuthorChips parts={data.skin.author_parts} />
					{/if}
				</div>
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
				<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-caption">
					{#if downloads > 0}
						<dt class="text-text-muted">{t("public.skin.downloads_label")}</dt>
						<dd class="text-text tabular-nums">{fmtNumber(downloads)}</dd>
					{/if}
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
				{#if data.skin.extras}
					{@const extras = data.skin.extras}
					<Button
						variant="secondary"
						href={extras.url}
						target={extras.in_place ? undefined : "_blank"}
					>
						<Icon name="package" class="size-4" />
						{t("public.skin.extras")}
						{#if extras.size}
							<span class="font-normal tabular-nums opacity-80">· {formatBytes(extras.size)}</span>
						{/if}
					</Button>
				{/if}
				{#if playerCount > 0}
					{#key data.skin._id}
						<UsedByChips players={data.skin.players} />
					{/key}
				{:else}
					<p class="text-caption text-text-muted">{t("public.skin.no_players")}</p>
				{/if}
			</aside>
		</div>

		<ScreenshotGrid
			bind:this={grid}
			images={data.skin.preview_images}
			hashes={data.skin.preview_hashes}
			main={banner}
			onopen={openViewer}
		/>

		{#if data.more_from.length > 0}
			<section aria-labelledby="more-from" class="mt-4 flex flex-col gap-4">
				<h2 id="more-from" class="text-section-title">{t("public.skin.more_from")}</h2>
				<div class="common-grid enter-rows" data-enter={enter.on ? "" : undefined}>
					{#each data.more_from as skin, i (skin._id)}
						<SkinCard {skin} players={skin.players} style="--i: {i}" />
					{/each}
				</div>
			</section>
		{/if}
	</div>
</main>

<ImageViewer
	bind:open={viewerOpen}
	bind:index={viewerIndex}
	skin={{ ...data.skin, author: data.skin.author_parts.map((part) => part.text).join("") }}
	download={downloadButton}
	opener={viewerOpener}
	onclose={(i) => (i === banner ? bannerButton : grid?.tile(i)) ?? bannerButton}
/>
