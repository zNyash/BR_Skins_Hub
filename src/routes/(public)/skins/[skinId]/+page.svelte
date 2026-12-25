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
	import { placeholderUrl } from "$lib/thumbhash";
	import DownloadButton from "./download-button.svelte";
	import AuthorChips from "./author-chips.svelte";
	import UsedByChips from "./used-by-chips.svelte";
	import ScreenshotGrid from "./screenshot-grid.svelte";
	import { bannerImage } from "./skin-page";

	let { data } = $props();

	const clipboard = useCopyLink();

	// Closed again when another skin's page reuses this component (back/forward).
	let viewerOpen = $derived.by(() => (data.skin._id, false));
	let viewerIndex = $derived.by(() => (data.skin._id, 0));
	let viewerOpener = $state<HTMLElement | null>(null);
	let grid = $state<ScreenshotGrid>();
	let bannerButton = $state<HTMLElement | null>(null);

	const banner = $derived(bannerImage(data.skin.preview_images));
	const bannerPlaceholder = $derived(
		banner === null ? undefined : placeholderUrl(data.skin.preview_hashes?.[banner])
	);
	// The optimizer couldn't serve the banner (say, over the month's limit): use the original.
	let bannerFailed = $derived.by(() => (data.skin._id, false));

	function openViewer(index: number, opener: HTMLElement) {
		viewerIndex = index;
		viewerOpener = opener;
		viewerOpen = true;
	}

	// Added here when the server counts the click (once an hour per visitor), so it shows without
	// a reload.
	// Both reset when another skin's page reuses this component.
	let extraDownloads = $derived.by(() => (data.skin._id, 0));
	// Bumped on each click to restart the arrow's drop animation.
	let drops = $derived.by(() => (data.skin._id, 0));
	const downloads = $derived(data.skin.download_count + extraDownloads);
	const playerCount = $derived(data.skin.players.length);

	async function handleDownload() {
		drops++;
		const id = data.skin._id;
		try {
			const res = await fetch(resolve("/api/skins/[id]/download", { id }), { method: "POST" });
			if (!res.ok) return;
			const { counted }: { counted: boolean } = await res.json();
			// The visitor may have moved to another skin meanwhile.
			if (counted && data.skin._id === id) extraDownloads++;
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
		<!-- Banner: one of the images, with the name and the download over its bottom. -->
		<div
			class="group relative flex min-h-[clamp(14rem,30vw,20rem)] items-end overflow-hidden rounded-lg bg-layer-1"
		>
			{#if banner !== null}
				{@const image = data.skin.preview_images[banner]}
				<button
					bind:this={bannerButton}
					type="button"
					aria-label={t("public.carousel.view_full", { n: banner + 1 })}
					class="absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color"
					onclick={(e) => openViewer(banner, e.currentTarget)}
				>
					<img
						src={image}
						srcset={bannerFailed ? undefined : optimizedSrcset(image, !dev)}
						sizes="(min-width: 1024px) 1040px, 100vw"
						loading="eager"
						decoding="async"
						alt=""
						onerror={() => (bannerFailed = true)}
						style={bannerPlaceholder ? `background-image: url("${bannerPlaceholder}")` : undefined}
						class="size-full bg-cover bg-center object-cover"
					/>
				</button>
			{/if}
			<div
				class="pointer-events-none absolute inset-0 bg-linear-to-b from-transparent from-40% to-crust/90"
			></div>
			{#if data.user}
				<ReportMenu
					target={{ type: "skin", id: data.skin._id, name: data.skin.name }}
					dashboardHref={can(data.user?.role, "content.edit")
						? resolve(`/dashboard/skins/${data.skin._id}`)
						: undefined}
				/>
			{/if}
			<div class="relative flex w-full flex-wrap items-end justify-between gap-4 p-4">
				<div class="flex min-w-0 flex-col gap-2">
					<h1 class="text-page-title text-balance break-words text-text">{data.skin.name}</h1>
					{#if data.skin.author}
						<AuthorChips parts={data.skin.author_parts} />
					{/if}
				</div>
				<div class="flex w-full gap-2 sm:w-auto">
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
			</div>
		</div>

		<!-- Phones read banner, panel, then the screenshots; wide screens put the panel on the right. -->
		<div class="flex flex-col gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_18rem] lg:items-start">
			<aside class="flex flex-col gap-4 rounded-lg bg-layer-1 p-4 lg:col-start-2 lg:row-start-1">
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
				{#if playerCount > 0}
					{#key data.skin._id}
						<UsedByChips players={data.skin.players} />
					{/key}
				{:else}
					<p class="text-caption text-text-muted">{t("public.skin.no_players")}</p>
				{/if}
			</aside>
			<div class="min-w-0 lg:col-start-1 lg:row-start-1">
				<ScreenshotGrid
					bind:this={grid}
					images={data.skin.preview_images}
					hashes={data.skin.preview_hashes}
					main={banner}
					onopen={openViewer}
				/>
			</div>
		</div>
	</div>
</main>

<ImageViewer
	bind:open={viewerOpen}
	bind:index={viewerIndex}
	skin={{ ...data.skin, author: data.skin.author_parts.map((part) => part.text).join("") }}
	download={downloadButton}
	opener={viewerOpener}
	onclose={(i) => grid?.tile(i) ?? bannerButton}
/>
