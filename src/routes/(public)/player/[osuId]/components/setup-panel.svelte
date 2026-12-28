<script lang="ts">
	import {
		CARD_IDS,
		CARD_INFO,
		CLIENT_LABELS,
		deviceImage,
		displaySetup,
		STORAGE_LABELS,
		pixelsPerMm,
		presentCards,
		rtMode,
		rtSingle,
		setupLayout,
		setupRows,
		shapeVsScreen,
		tabletGraph,
		tabletUsedPercent,
		type CardId,
		type Setup,
		type Shape
	} from "$lib/setup/setup";
	import { cn } from "@brskins/ui/utils";
	import { t as tr } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import type { PlayerWithSkins } from "$lib/types";
	import { FadeText } from "@brskins/ui/fade-text";
	import { Icon } from "@brskins/ui/icon";
	import { Badge, type BadgeVariant } from "@brskins/ui/primitives/badge";
	import { SvelteSet } from "svelte/reactivity";
	import type { AnimationConfig } from "svelte/animate";
	import { expoOut } from "svelte/easing";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { createMainInput } from "../main-input.svelte";
	import CardEditor from "./card-editor.svelte";
	import FilterChips from "./tablet-filter-chips.svelte";
	import Keycap from "./keycap.svelte";
	import SetupCard from "./setup-card.svelte";
	import DeviceDialog from "$comp/device-dialog.svelte";
	import { page } from "$app/state";
	import { resolve } from "$app/paths";
	import { can } from "$convex/lib/roles";
	import TabletDiagram from "./tablet-diagram.svelte";
	import TabletEditor from "./tablet-editor.svelte";

	const RT_BADGE = {
		enabled: { text: "public.setup.rt_enabled", variant: "accent" },
		unsupported: { text: "public.setup.rt_unsupported", variant: "soft" }
	} satisfies Record<string, { text: TKey; variant: BadgeVariant }>;

	// With Edit on, every card with data is its editor, in its own spot and width; an empty card
	// shows its "Add …" prompt, which opens its editor until Edit goes off. Edit off is the
	// visitor view.
	let { player, editing }: { player: PlayerWithSkins; editing: boolean } = $props();

	const setup = $derived(displaySetup(player.setup ?? {}, player.devices));
	// Editors get every card (empty ones offer to add data); visitors only the ones with data.
	const rows = $derived(setupRows(setupLayout(editing ? new Set(CARD_IDS) : presentCards(setup))));

	// Empty cards whose editor was opened from their "Add …" prompt; forgotten when Edit goes off.
	const added = new SvelteSet<CardId>();
	$effect(() => {
		if (!editing) added.clear();
	});
	const isOpen = (id: CardId) => editing && (Boolean(setup[id]) || added.has(id));

	// Main input spans the tablet and mouse cards, so both editors share this one draft.
	const main = createMainInput(() => player);
	registerEditor(main);

	// Cards that move only glide to their new place: no scaling, so text never stretches.
	// The site's speed token and curve (expoOut is cubic-bezier(0.16, 1, 0.3, 1)).
	function glide(node: Element, { from, to }: { from: DOMRect; to: DOMRect }): AnimationConfig {
		const dx = from.left - to.left;
		const dy = from.top - to.top;
		if (!dx && !dy) return { duration: 0 };
		const value = getComputedStyle(document.documentElement).getPropertyValue("--duration-slow");
		const duration = matchMedia("(prefers-reduced-motion: reduce)").matches
			? 0
			: parseFloat(value) || 200;
		return { duration, easing: expoOut, css: (_t, u) => `translate: ${u * dx}px ${u * dy}px;` };
	}

	// Tiles wrap and the last one in a row stretches, so hidden values never leave holes.
	const TILES = "flex flex-wrap gap-3";
	const modelOf = (id: CardId) =>
		id === "keyboard" || id === "tablet" || id === "mouse" || id === "monitor"
			? setup[id]?.model || undefined
			: undefined;
	const colorOf = (id: CardId) =>
		id === "keyboard" || id === "mouse" ? setup[id]?.color || undefined : undefined;
	const imageOf = (id: CardId) =>
		id === "keyboard" || id === "mouse"
			? deviceImage(player.devices[id], colorOf(id))
			: id === "tablet" || id === "monitor"
				? player.devices[id]?.image_url
				: undefined;
	const linkedDevice = (id: CardId) =>
		!editing && (id === "keyboard" || id === "tablet" || id === "mouse" || id === "monitor")
			? player.devices[id]
			: undefined;

	// The card whose device the dialog shows. It stays set after closing, so the dialog can
	// animate out and hand over to the report dialog.
	let dialogCard = $state<CardId>();
	let dialogOpen = $state(false);
	const dialogDevice = $derived(dialogCard && linkedDevice(dialogCard));
	const user = $derived(page.data.user);
	const dashboardHref = $derived(
		dialogDevice && can(user?.role, "content.edit")
			? resolve(`/dashboard/devices/${dialogDevice._id}`)
			: undefined
	);
	function openDevice(id: CardId) {
		dialogCard = id;
		dialogOpen = true;
	}
	const pair = (a?: number, b?: number) =>
		a !== undefined && b !== undefined ? `${a} × ${b}` : undefined;
	const PC_ROWS = [
		["public.setup.os", "os"],
		["public.setup.cpu", "cpu"],
		["public.setup.gpu", "gpu"],
		["public.setup.motherboard", "motherboard"],
		["public.setup.ram", "ram"],
		["public.setup.cooler", "cooler"]
	] as const;
	const ratio = (n: number) => `${n.toFixed(2)} : 1`;

	function tabletUsedTile(tablet: NonNullable<Setup["tablet"]>) {
		const percent = tabletUsedPercent(tablet);
		if (percent === null) return null;
		const graph = tabletGraph(tablet);
		if (graph.kind === "full" && graph.over) {
			return { value: tr("public.setup.past_edge"), unit: "" };
		}
		return { value: percent.toFixed(1), unit: "%" };
	}

	function speedTile(tablet: NonNullable<Setup["tablet"]>) {
		const speed = pixelsPerMm(tablet, setup.monitor);
		if (!speed) return null;
		if (speed.same) {
			return { value: speed.across.toFixed(1), caption: tr("public.setup.speed_caption") };
		}
		return {
			value: `${speed.across.toFixed(1)} · ${speed.down.toFixed(1)}`,
			caption: tr("public.setup.speed_caption_split")
		};
	}

	function shapeTile(tablet: NonNullable<Setup["tablet"]>) {
		const shapes = shapeVsScreen(tablet, setup.monitor);
		if (!shapes) return null;
		let caption = tr("public.setup.shape_same");
		if (!shapes.same) {
			caption = tr("public.setup.shape_screen", { ratio: ratio(shapes.screen) });
		}
		return { value: ratio(shapes.area), caption };
	}

	const onOff = (on?: boolean) =>
		on === undefined ? undefined : tr(on ? "public.setup.on" : "public.setup.off");
</script>

<!-- A value the player didn't set isn't shown at all. Every value is one size, so a row reads evenly;
     long text (switch names, frame limiter) starts twice as wide so it rarely needs to fade out. -->
{#snippet tile(
	label: TKey,
	value: string | number | undefined,
	unit = "",
	opts: { wide?: boolean; hot?: boolean; caption?: string } = {}
)}
	{#if value !== undefined && value !== ""}
		<div
			class={cn(
				"flex min-h-18 min-w-0 flex-1 basis-32 flex-col justify-between gap-2 rounded-md bg-layer-2 p-3",
				opts.wide && "basis-64"
			)}
		>
			<span class="text-label trim text-text-muted">{tr(label)}</span>
			<FadeText
				text={String(value)}
				class={cn("text-section-title trim", opts.hot && "text-accent-color")}
			>
				<!-- ° and × sit on the number; other units keep a space. -->
				{#if unit}
					<span class="text-body text-text-muted"
						>{unit === "°" || unit === "×" ? unit : `\u00a0${unit}`}</span
					>
				{/if}
			</FadeText>
			{#if opts.caption}
				<span class="text-caption text-text-muted">{opts.caption}</span>
			{/if}
		</div>
	{/if}
{/snippet}

{#snippet addPrompt(id: CardId)}
	<button
		type="button"
		class="flex min-h-24 flex-1 items-center justify-center gap-2 rounded-lg border border-dashed border-layer-5 text-body text-text-muted transition-colors duration-fast hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color"
		onclick={() => added.add(id)}
	>
		<Icon name="plus" class="size-4" />
		{tr(CARD_INFO[id].add)}
	</button>
{/snippet}

{#snippet slot(id: CardId, shape: Shape)}
	{@const info = CARD_INFO[id]}
	<div class="slot @container flex min-w-0 flex-col" data-card={id}>
		{#if isOpen(id)}
			{#if id === "tablet"}
				<TabletEditor {player} {main} />
			{:else}
				<CardEditor {id} {player} {main} />
			{/if}
		{:else}
			{#snippet clientBadge()}
				{#if setup.in_game?.client}
					<Badge variant="soft">{CLIENT_LABELS[setup.in_game.client]}</Badge>
				{/if}
			{/snippet}
			{#snippet rtBadge()}
				{@const rt = setup.keyboard?.rapid_trigger}
				<!-- Rapid trigger off is the usual case, so it gets no badge. -->
				{#if rt && rt !== "disabled"}
					<Badge variant={RT_BADGE[rt].variant}>{tr(RT_BADGE[rt].text)}</Badge>
				{/if}
			{/snippet}
			{@const deviceName = modelOf(id)}
			{@const color = colorOf(id)}
			<!-- The device's name is the title; the kind of device (and its color) follows it in
			     small text. -->
			<SetupCard
				title={deviceName ?? tr(info.title)}
				caption={deviceName ? [tr(info.title), color].filter(Boolean).join(" · ") : color}
				image={imageOf(id)}
				icon={info.icon}
				mainInput={setup.main_input === id && Boolean(setup[id])}
				badge={id === "keyboard" ? rtBadge : id === "in_game" ? clientBadge : undefined}
				onOpen={linkedDevice(id) ? () => openDevice(id) : undefined}
				class="flex-1"
			>
				{#if !setup[id]}
					{@render addPrompt(id)}
				{:else if id === "keyboard" && setup.keyboard}
					{@const k = setup.keyboard}
					{@const mode = rtMode(k)}
					<div class={TILES}>
						{#if k.keybinds?.osu?.length}
							<!-- Never squeezed below its keys; grows like the other tiles. -->
							<div
								class="flex h-18 flex-[1_0_auto] flex-col justify-between gap-2 rounded-md bg-layer-2 p-3"
							>
								<span class="text-label trim text-text-muted">{tr("public.setup.osu_keys")}</span>
								<div class="flex gap-1.5">
									{#each k.keybinds.osu as key, i (i)}
										<Keycap {key} />
									{/each}
								</div>
							</div>
						{/if}
						{@render tile("public.setup.switch", k.switch, "", { wide: true })}
						{@render tile("public.setup.actuation", k.actuation, "mm")}
						{#if mode === "single"}
							{@render tile("public.setup.rapid_trigger", rtSingle(k), "mm", { hot: true })}
						{:else if mode === "split"}
							{@render tile("public.setup.rt_press", k.rt_press, "mm", { hot: true })}
							{@render tile("public.setup.rt_release", k.rt_release, "mm", { hot: true })}
						{/if}
					</div>
				{:else if id === "tablet" && setup.tablet}
					{@const t = setup.tablet}
					{#snippet tabletInfo()}
						{@const used = tabletUsedTile(t)}
						{@const speed = speedTile(t)}
						<!-- The tall slot has no room for a third number, so Shape is full width only. -->
						{@const proportion = shape === "tall" ? null : shapeTile(t)}
						<div class={TILES}>
							{@render tile("public.setup.rotation", t.rotation || undefined, "°")}
							{@render tile("public.setup.tablet_used", used?.value, used?.unit)}
							<!-- The tall slot shows speed under the drawing instead. -->
							{#if shape !== "tall"}
								{@render tile("public.setup.speed", speed?.value, "px/mm", {
									caption: speed?.caption
								})}
							{/if}
							{@render tile("public.setup.shape", proportion?.value, "", {
								caption: proportion?.caption
							})}
						</div>
					{/snippet}
					{#if shape === "tall"}
						<!-- Mouse + Monitor set the height; the diagram takes what's left. -->
						{@render tabletInfo()}
						<TabletDiagram
							tablet={t}
							class="tall-diagram min-h-0 flex-1 basis-0 max-md:h-50 max-md:flex-none"
						/>
						{@const speed = speedTile(t)}
						<div class="flex items-center gap-3">
							<div class="min-w-0 flex-1">
								<FilterChips filters={t.filters ?? []} />
							</div>
							{#if speed}
								<span
									data-speed-line
									title={speed.caption}
									class="shrink-0 text-caption whitespace-nowrap text-text tabular-nums"
								>
									<span class="sr-only">{tr("public.setup.speed")}</span>
									{speed.value}
									<span class="text-text-muted">px/mm</span>
								</span>
							{/if}
						</div>
					{:else}
						<!-- Nothing beside it to pair with: full width, the drawing on a row of its own. -->
						{@render tabletInfo()}
						<TabletDiagram tablet={t} class="h-50" />
						<FilterChips filters={t.filters ?? []} />
					{/if}
				{:else if id === "mouse" && setup.mouse}
					{@const m = setup.mouse}
					<div class={TILES}>
						{@render tile("public.setup.dpi", m.dpi)}
						{@render tile("public.setup.polling_rate", m.polling_hz, "Hz")}
					</div>
				{:else if id === "monitor" && setup.monitor}
					{@const m = setup.monitor}
					<div class={TILES}>
						{@render tile("public.setup.refresh_rate", m.refresh_hz, "Hz")}
						{@render tile("public.setup.size", m.size_in, tr("public.setup.inches"))}
						{@render tile("public.setup.resolution", pair(m.res_w, m.res_h))}
					</div>
				{:else if id === "in_game" && setup.in_game}
					{@const g = setup.in_game}
					<div class={TILES}>
						{@render tile("public.setup.sensitivity", g.sensitivity, "×")}
						{@render tile("public.setup.raw_input", onOff(g.raw_input))}
						{@render tile("public.setup.cursor_size", g.cursor_size, "×")}
						{@render tile("public.setup.frame_limiter", g.frame_limiter, "", { wide: true })}
						{@render tile("public.setup.audio_offset", g.audio_offset_ms, "ms")}
					</div>
				{:else if id === "pc" && setup.pc}
					{@const pc = setup.pc}
					<dl class="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6 gap-y-4">
						{#each PC_ROWS as [label, part] (label)}
							{@const value = pc[part]}
							{#if value}
								<div class="flex flex-col gap-1">
									<dt class="text-label text-text-muted">{tr(label)}</dt>
									<dd class="text-body-strong break-words">{value}</dd>
								</div>
							{/if}
						{/each}
						{#if pc.storage?.length}
							<div class="flex flex-col gap-1">
								<dt class="text-label text-text-muted">{tr("public.setup.storage")}</dt>
								{#each pc.storage as drive, i (i)}
									<dd class="text-body-strong break-words">
										{STORAGE_LABELS[drive.kind]} · {drive.name}
									</dd>
								{/each}
							</div>
						{/if}
					</dl>
				{/if}
			</SetupCard>
		{/if}
	</div>
{/snippet}

<!-- Rows, not one grid: an open card never changes its width or column, it only grows, so only
     what's below it moves. The tablet and the Mouse/Monitor stack are two columns that grow on
     their own (one grid would stretch the other side to match). -->
<div class="board flex flex-col gap-4" role="tabpanel" data-edit={editing || undefined}>
	{#each rows as g (g.key)}
		{@const anyOpen = g.items.some((c) => isOpen(c.id))}
		<div animate:glide class="min-w-0">
			{#if g.kind === "full"}
				{@render slot(g.items[0].id, g.items[0].shape)}
			{:else if g.kind === "split"}
				<div
					class={cn(
						"grid grid-cols-1 gap-4 md:grid-cols-2",
						anyOpen && "split-open md:items-start"
					)}
				>
					{@render slot(g.items[0].id, g.items[0].shape)}
					<!-- The last card stretches, so a tablet taller than the stack leaves no hole under it. -->
					<div class="flex min-w-0 flex-col gap-4 [&>.slot:last-child]:flex-1">
						{#each g.items.slice(1) as c (c.id)}{@render slot(c.id, c.shape)}{/each}
					</div>
				</div>
			{:else}
				<div class={cn("grid grid-cols-1 gap-4 md:grid-cols-2", anyOpen && "md:items-start")}>
					{#each g.items as c (c.id)}{@render slot(c.id, c.shape)}{/each}
				</div>
			{/if}
		</div>
	{/each}
</div>

{#if dialogCard && dialogDevice}
	{#key dialogDevice._id}
		<DeviceDialog
			bind:open={dialogOpen}
			device={dialogDevice}
			kind={tr(CARD_INFO[dialogCard].title)}
			color={colorOf(dialogCard)}
			{dashboardHref}
			signedIn={Boolean(user)}
		/>
	{/key}
{/if}

<style>
	/* The page keeps the clicked card in place itself; the browser's own scroll anchoring would
	   pick a node inside the card being swapped and nudge the page. */
	.board {
		overflow-anchor: none;
	}

	/* The tall tablet's drawing fills whatever its stretched card leaves. While the stack beside
	   it is being edited the card stops stretching, so the drawing keeps a height of its own. */
	@media (width >= 48rem) {
		.split-open :global(.tall-diagram) {
			min-height: 10rem;
		}
	}

	/* Edit off: the owner's view is the visitor's, except a faint pencil while hovering a card,
	   which switches Edit on and opens that card in one click. */
	.board:not([data-edit]) .slot :global(button[aria-label^="Edit "]) {
		opacity: 0;
		transition: opacity var(--duration-base) var(--ease-out);
	}
	.board:not([data-edit]) .slot:hover :global(button[aria-label^="Edit "]),
	.board:not([data-edit]) .slot :global(button[aria-label^="Edit "]:focus-visible) {
		opacity: 0.7;
	}
</style>
