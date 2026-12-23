<script lang="ts">
	import "$lib/bio/bio.css";
	import type { IconData } from "@brskins/ui/lucide-icon";
	import { Card } from "@brskins/ui/card";
	import { cn } from "@brskins/ui/utils";
	import { highlightCode } from "$lib/bio/highlight";
	import { OSU_ICONS } from "$lib/bio/osu-icons";
	import { MOCKUP_LOOKS, scopedLookStyle } from "./looks";

	let { data } = $props();

	let lookIndex = $state(0);
	const style = $derived(scopedLookStyle(MOCKUP_LOOKS[lookIndex].look));

	// What the renderer will write for an icon; hand-built here with the same markup.
	const svg = (icon: IconData | undefined, cls = "bio-icon") =>
		icon
			? `<svg class="${cls}" viewBox="0 0 ${icon.width} ${icon.height}" aria-hidden="true">${icon.body}</svg>`
			: "";
	const lucide = (name: string, cls?: string) => svg(data.icons[name], cls);
	const osu = (name: string) => svg(OSU_ICONS[name]);

	const tsSample = highlightCode(
		`// my tablet area, in mm
type Area = { width: number; height: number };
const area: Area = { width: 72.5, height: 45.3 };
export function ratio(a: Area) {
	return a.width / a.height;
}`,
		"ts"
	)!;
	const iniSample = highlightCode(
		`[General]
Name: whitecat 2.1
Author: whitecat
// cursor
CursorRotate: 0

[Colours]
Combo1: 255,128,0`,
		"ini"
	)!;

	// Sample pictures, made here so the page needs no outside host.
	const picture = (w: number, h: number, a: string, b: string, label: string) =>
		"data:image/svg+xml," +
		encodeURIComponent(
			`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="g" x1="0" x2="1" y1="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><text x="50%" y="50%" fill="white" font-family="sans-serif" font-size="28" text-anchor="middle" dominant-baseline="middle">${label}</text></svg>`
		);
	const banner = picture(640, 200, "#ff66aa", "#6633ff", "[img] 640×200");
	const mapImage = picture(600, 240, "#1e3a5f", "#0f766e", "");
	const flagBr =
		"data:image/svg+xml," +
		encodeURIComponent(
			'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 28 20"><rect width="28" height="20" fill="#009c3b"/><path d="M14 2 26 10 14 18 2 10Z" fill="#ffdf00"/><circle cx="14" cy="10" r="4.6" fill="#002776"/></svg>'
		);
</script>

{#snippet raw(html: string)}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -- icon SVGs, highlight.js and renderBio output (escaped) -->
	{@html html}
{/snippet}

{#snippet section(title: string, code: string)}
	<div class="flex flex-col gap-2">
		<div class="flex items-baseline justify-between gap-4">
			<h2 class="text-card-title">{title}</h2>
		</div>
		<pre
			class="rounded-md bg-layer-2 px-3 py-2 text-caption whitespace-pre-wrap text-text-muted">{code}</pre>
	</div>
{/snippet}

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<div class="flex flex-wrap items-center justify-between gap-4">
			<h1 class="text-page-title">Description tags</h1>
			<div class="flex gap-1 rounded-md bg-layer-1 p-1" role="group" aria-label="Look">
				{#each MOCKUP_LOOKS as option, i (option.label)}
					<button
						type="button"
						aria-pressed={lookIndex === i}
						class={cn(
							"h-8 rounded-sm px-3 text-body-strong transition-colors",
							lookIndex === i ? "bg-layer-3 text-text" : "text-text-muted hover:bg-layer-2"
						)}
						onclick={() => (lookIndex = i)}
					>
						{option.label}
					</button>
				{/each}
			</div>
		</div>

		<!-- The look applies to everything below, like a player's page -->
		<div {style} class="flex flex-col gap-6 rounded-xl bg-surface p-4 text-text">
			{#each data.reference as group (group.title)}
				<Card>
					<div class="flex flex-col gap-6">
						<h2 class="text-section-title">{group.title}</h2>
						{#each group.tags as doc (doc.tag)}
							<section class="flex flex-col gap-3">
								<h3 class="font-mono text-card-title">{doc.tag}</h3>
								<p class="text-body text-text-muted">{doc.does}</p>
								{#if doc.settings.length}
									<dl class="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-body">
										{#each doc.settings as setting (setting.name)}
											<dt class="font-mono text-accent-color">{setting.name}</dt>
											<dd class="text-text-muted">{setting.options}</dd>
										{/each}
									</dl>
								{/if}
								<pre
									class="rounded-md bg-layer-2 px-3 py-2 font-mono text-caption whitespace-pre-wrap text-text-muted">{doc.example}</pre>
								{@render raw(doc.html)}
							</section>
						{/each}
					</div>
				</Card>
			{/each}

			<h2 class="text-section-title">Hand-built mockups</h2>
			<Card>
				<div class="flex flex-col gap-6">
					{@render section(
						"Notices: the four types",
						"[notice type=info]…[/notice]  type=warning  type=danger  type=success"
					)}
					<div class="bio">
						<div class="bio-notice" data-type="info" data-depth="1">
							{@render raw(lucide("info", "bio-notice-icon"))}
							<div class="bio-notice-body">
								Skins on this page are my own edits. Ask before reuploading them.
							</div>
						</div>
						<div class="bio-notice" data-type="warning" data-depth="1">
							{@render raw(lucide("triangle-alert", "bio-notice-icon"))}
							<div class="bio-notice-body">This skin is still a work in progress.</div>
						</div>
						<div class="bio-notice" data-type="danger" data-depth="1">
							{@render raw(lucide("octagon-alert", "bio-notice-icon"))}
							<div class="bio-notice-body">Don't use the old download link, it's broken.</div>
						</div>
						<div class="bio-notice" data-type="success" data-depth="1">
							{@render raw(lucide("circle-check", "bio-notice-icon"))}
							<div class="bio-notice-body">Updated for the new ranking system.</div>
						</div>
					</div>

					{@render section(
						"Notices: title, custom hue, no icon, plain",
						"[notice type=info][title]About me[/title]…[/notice]\n[notice color=300 icon=star]…[/notice]\n[notice color=180]…[/notice]\n[notice]…[/notice]"
					)}
					<div class="bio">
						<div class="bio-notice" data-type="info" data-depth="1">
							{@render raw(lucide("info", "bio-notice-icon"))}
							<div class="bio-notice-body">
								<div class="bio-notice-title">About me</div>
								<div>Tablet player from São Paulo, mostly farming jump maps.</div>
							</div>
						</div>
						<div class="bio-notice" style="--bio-h: 300" data-depth="1">
							{@render raw(lucide("star", "bio-notice-icon"))}
							<div class="bio-notice-body">A notice with color=300 and icon=star.</div>
						</div>
						<div class="bio-notice" style="--bio-h: 180" data-depth="1">
							<div class="bio-notice-body">A notice with color=180 and no icon: just the tint.</div>
						</div>
						<div class="bio-notice" data-depth="1">
							<div class="bio-notice-body">
								A plain [notice], like osu!'s box. Pasted osu! pages look like this.
							</div>
						</div>
					</div>

					{@render section(
						"Notices nested 2 and 3 deep",
						"[notice]\n    [title]Setup[/title]\n    [notice type=success]…\n        [notice]…[/notice]\n    [/notice]\n[/notice]"
					)}
					<div class="bio">
						<div class="bio-notice" data-depth="1">
							<div class="bio-notice-body">
								<div class="bio-notice-title">Setup</div>
								<div>Everything I play on, grouped.</div>
								<div class="bio-notice" data-type="success" data-depth="2">
									{@render raw(lucide("circle-check", "bio-notice-icon"))}
									<div class="bio-notice-body">
										<div class="bio-notice-title">Tablet</div>
										<div>Wacom CTL-472, small area.</div>
										<div class="bio-notice" data-depth="2">
											{@render raw(lucide("keyboard", "bio-notice-icon"))}
											<div class="bio-notice-body">Keyboard: Wooting 60HE, rapid trigger on.</div>
										</div>
									</div>
								</div>
							</div>
						</div>
					</div>

					{@render section("Collapsibles", "[box=My skins]…[/box]   [spoilerbox]…[/spoilerbox]")}
					<div class="bio">
						<details class="bio-box" data-depth="1">
							<summary>My skins (closed)</summary>
							<div class="bio-box-body">Hidden until opened.</div>
						</details>
						<details class="bio-box" data-depth="1" open>
							<summary>My skins (open)</summary>
							<div class="bio-box-body">
								<div>The box's body, one layer up from the card.</div>
								<div class="bio-notice" data-type="info" data-depth="2">
									{@render raw(lucide("info", "bio-notice-icon"))}
									<div class="bio-notice-body">A notice inside a box goes one layer up.</div>
								</div>
							</div>
						</details>
						<details class="bio-box" data-depth="1">
							<summary>SPOILER</summary>
							<div class="bio-box-body">A spoilerbox's body.</div>
						</details>
					</div>

					{@render section("Headings", "[heading]…[/heading]  [heading=2]…  [heading=3]…")}
					<div class="bio">
						<h2 class="bio-heading" data-level="1">Heading level 1</h2>
						<h3 class="bio-heading" data-level="2">Heading level 2</h3>
						<h4 class="bio-heading" data-level="3">Heading level 3</h4>
						<div>Body text under the headings, to see the steps.</div>
					</div>

					{@render section(
						"Text styles, colors and sizes",
						"[b] [i] [u] [s]  [color=#ff66aa] [color=#111] [color=#fff]  [size=30] [size=200]\n[spoiler]…[/spoiler]  [c]…[/c]"
					)}
					<div class="bio">
						<div>
							<strong>Bold</strong>, <em>italic</em>, <u>underline</u>, <del>strike</del>.
							<span
								class="bio-color"
								style="--bio-color-l:0.71;--bio-color-c:0.19;--bio-color-h:355">#ff66aa pink</span
							>,
							<span class="bio-color" style="--bio-color-l:0.18;--bio-color-c:0;--bio-color-h:0"
								>#111 (too dark, lifted)</span
							>,
							<span class="bio-color" style="--bio-color-l:1;--bio-color-c:0;--bio-color-h:0"
								>#fff (white)</span
							>,
							<span
								class="bio-color"
								style="--bio-color-l:0.45;--bio-color-c:0.31;--bio-color-h:264">#0000ff blue</span
							>.
						</div>
						<div>
							<span class="bio-size" style="font-size: 30%">size 30</span> ·
							<span class="bio-size" style="font-size: 200%">size 200</span>
						</div>
						<div>
							A spoiler:
							<label class="bio-spoiler"
								><input type="checkbox" class="bio-spoiler-toggle" aria-label="Show spoiler" />my
								rank is 4 digits</label
							>. And some
							<code class="bio-inline-code">inline code</code>.
						</div>
					</div>

					{@render section(
						"Code blocks",
						"[code]…[/code]   [code lang=ts]…[/code]   [code lang=ini]…[/code]"
					)}
					<div class="bio">
						<pre class="bio-code">Area: 72.5 × 45.3 mm
Offset: X 76.2, Y 47.6
  rotation: 0°</pre>
						<div class="bio-code-block">
							<div class="bio-code-lang">TypeScript <span>.ts</span></div>
							<pre class="bio-code">{@render raw(tsSample)}</pre>
						</div>
						<div class="bio-code-block">
							<div class="bio-code-lang">INI <span>.ini</span></div>
							<pre class="bio-code">{@render raw(iniSample)}</pre>
						</div>
					</div>

					{@render section("Lists", "[list][*]…[/list]   [list=1]Favourite mappers[*]…[/list]")}
					<div class="bio">
						<ul class="bio-list">
							<li>Jumps</li>
							<li>Streams</li>
							<li>Tech</li>
						</ul>
						<div class="bio-list-title">Favourite mappers</div>
						<ol class="bio-list">
							<li>Sotarks</li>
							<li>Shiirn</li>
						</ol>
					</div>

					{@render section("Quotes", '[quote="Ana"]…[/quote]   [quote]…[/quote]')}
					<div class="bio">
						<blockquote class="bio-quote">
							<div class="bio-quote-author">Ana wrote:</div>
							<div>Best skin I've used this year.</div>
						</blockquote>
						<blockquote class="bio-quote">
							<div>A quote with no author.</div>
						</blockquote>
					</div>

					{@render section("Alignment", "[centre]…[/centre]  [right]…[/right]")}
					<div class="bio">
						<div class="bio-align" data-align="centre">Centred text, like most osu! pages.</div>
						<div class="bio-align" data-align="right">Right-aligned text.</div>
					</div>

					{@render section(
						"Image and image map",
						"[img]…[/img]\n[imagemap]\nhttps://…/map.png\n5 15 40 70 https://osu.ppy.sh Profile\n55 15 40 70 # Not a link\n[/imagemap]"
					)}
					<div class="bio">
						<div class="bio-align" data-align="centre">
							<img class="bio-img" src={banner} alt="" loading="lazy" width="640" height="200" />
						</div>
						<div class="bio-imagemap">
							<img src={mapImage} alt="" loading="lazy" width="600" height="240" />
							<a
								class="bio-imagemap-area"
								href="https://osu.ppy.sh"
								title="Profile"
								style="left:5%;top:15%;width:40%;height:70%"
								target="_blank"
								rel="nofollow ugc noopener noreferrer"
								aria-label="Profile"
							></a>
							<span
								class="bio-imagemap-area"
								title="Not a link"
								style="left:55%;top:15%;width:40%;height:70%"
							></span>
						</div>
					</div>

					{@render section(
						"Links and buttons",
						"[url=…]my channel[/url]  [button=… icon=download]Download skin[/button]  [button=…]Twitch[/button]"
					)}
					<div class="bio">
						<div>
							Check <a
								href="https://example.com"
								target="_blank"
								rel="nofollow ugc noopener noreferrer">my channel</a
							> for replays.
						</div>
						<div class="flex flex-wrap gap-2">
							<a
								class="bio-button"
								href="https://example.com"
								target="_blank"
								rel="nofollow ugc noopener noreferrer"
								>{@render raw(lucide("download"))}Download skin</a
							>
							<a
								class="bio-button"
								href="https://example.com"
								target="_blank"
								rel="nofollow ugc noopener noreferrer">Twitch</a
							>
						</div>
					</div>

					{@render section(
						"Inline icons",
						"[icon=heart] [icon=mouse] [icon=mode-osu] [icon=mode-taiko] [icon=mode-catch] [icon=mode-mania] [icon=flag-br]"
					)}
					<div class="bio">
						<div>
							I {@render raw(lucide("heart"))} this game. I play {@render raw(lucide("mouse"))} mouse
							in
							{@render raw(osu("mode-osu"))} standard, sometimes {@render raw(osu("mode-taiko"))} taiko,
							{@render raw(osu("mode-catch"))} catch and {@render raw(osu("mode-mania"))} mania. From
							<img class="bio-icon" src={flagBr} alt="" /> Brazil.
						</div>
						<div class="bio-heading" data-level="2">
							{@render raw(osu("mode-osu"))} Icons scale with headings too
						</div>
					</div>
				</div>
			</Card>
		</div>
	</div>
</div>
