<script lang="ts" module>
	import type { CardId as Card } from "$lib/setup/setup";

	export const CARD_INFO: Record<Card, { title: string; icon: string }> = {
		keyboard: { title: "Keyboard", icon: "keyboard" },
		tablet: { title: "Tablet", icon: "tablet" },
		mouse: { title: "Mouse", icon: "mouse" },
		monitor: { title: "Monitor", icon: "monitor" },
		in_game: { title: "In-game", icon: "gamepad-2" },
		pc: { title: "PC", icon: "cpu" }
	};
</script>

<script lang="ts">
	import {
		CARD_IDS,
		displaySetup,
		STORAGE_LABELS,
		presentCards,
		diagramRatio,
		rtMode,
		setupLayout,
		type CardId,
		type Shape
	} from "$lib/setup/setup";
	import { cn } from "$lib/utils";
	import type { PlayerWithSkins } from "$lib/types";
	import FadeText from "$comp/fade-text.svelte";
	import Icon from "$comp/icon.svelte";
	import { Badge, type BadgeVariant } from "$comp/ui/badge";
	import FilterChips from "./tablet-filter-chips.svelte";
	import SetupCard from "./setup-card.svelte";
	import TabletDiagram from "./tablet-diagram.svelte";

	const SHAPE_CLASS: Record<Shape, string> = {
		full: "md:col-span-2",
		half: "",
		tall: "md:row-span-2"
	};

	const RT_BADGE = {
		enabled: { text: "Rapid trigger enabled", variant: "accent" },
		disabled: { text: "Rapid trigger disabled", variant: "soft" },
		unsupported: { text: "No rapid trigger", variant: "soft" }
	} satisfies Record<string, { text: string; variant: BadgeVariant }>;

	let {
		player,
		canEdit,
		onEdit
	}: { player: PlayerWithSkins; canEdit: boolean; onEdit: (card: CardId) => void } = $props();

	const setup = $derived(displaySetup(player.setup ?? {}, player.devices));
	// Editors get every card (empty ones offer to add data); visitors only the ones with data.
	const layout = $derived(setupLayout(canEdit ? new Set(CARD_IDS) : presentCards(setup)));

	// Tiles wrap and the last one in a row stretches, so hidden values never leave holes.
	const TILES = "flex flex-wrap gap-3";
	const modelOf = (id: CardId) =>
		id === "keyboard" || id === "tablet" || id === "mouse" || id === "monitor"
			? setup[id]?.model || undefined
			: undefined;
	const imageOf = (id: CardId) =>
		id === "keyboard" || id === "tablet" || id === "mouse" || id === "monitor"
			? player.devices[id]?.image_url
			: undefined;
	const pair = (a?: number, b?: number) =>
		a !== undefined && b !== undefined ? `${a} × ${b}` : undefined;
	const onOff = (on?: boolean) => (on === undefined ? undefined : on ? "On" : "Off");
</script>

<!-- A value the player didn't set isn't shown at all. Long text (switch names, frame limiter)
     starts twice as wide so it rarely needs to fade out. -->
{#snippet tile(
	label: string,
	value: string | number | undefined,
	unit = "",
	opts: { text?: boolean; wide?: boolean; hot?: boolean } = {}
)}
	{#if value !== undefined && value !== ""}
		<div
			class={cn(
				"flex h-18 min-w-0 flex-1 basis-32 flex-col justify-between gap-2 rounded-md bg-layer-2 p-3",
				opts.wide && "basis-64"
			)}
		>
			<span class="text-label trim text-text-muted">{label}</span>
			<FadeText
				text={String(value)}
				class={cn(
					"trim",
					opts.text ? "text-card-title" : "text-value-lg",
					opts.hot && "text-accent-color"
				)}
			>
				{#if unit}
					<span class="text-caption text-text-muted">&nbsp;{unit}</span>
				{/if}
			</FadeText>
		</div>
	{/if}
{/snippet}

{#snippet addPrompt(id: CardId)}
	<button
		type="button"
		class="flex min-h-24 flex-1 items-center justify-center gap-2 rounded-lg border border-dashed border-layer-5 text-body text-text-muted transition-colors duration-fast hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color"
		onclick={() => onEdit(id)}
	>
		<Icon name="plus" class="size-4" />
		Add {CARD_INFO[id].title.toLowerCase()}…
	</button>
{/snippet}

<div role="tabpanel" class="grid grid-cols-1 gap-4 md:grid-cols-2">
	{#each layout as { id, shape } (id)}
		{@const info = CARD_INFO[id]}
		{#snippet rtBadge()}
			{@const rt = setup.keyboard?.rapid_trigger}
			{#if rt}
				<Badge variant={RT_BADGE[rt].variant}>{RT_BADGE[rt].text}</Badge>
			{/if}
		{/snippet}
		{@const deviceName = modelOf(id)}
		<!-- The device's name is the title; the kind of device follows it in small text. -->
		<SetupCard
			title={deviceName ?? info.title}
			caption={deviceName ? info.title : undefined}
			image={imageOf(id)}
			icon={info.icon}
			mainInput={setup.main_input === id && Boolean(setup[id])}
			{canEdit}
			onEdit={() => onEdit(id)}
			badge={id === "keyboard" ? rtBadge : undefined}
			class={SHAPE_CLASS[shape]}
		>
			{#if !setup[id]}
				{@render addPrompt(id)}
			{:else if id === "keyboard" && setup.keyboard}
				{@const k = setup.keyboard}
				{@const mode = rtMode(k)}
				<div class={TILES}>
					{@render tile("Switch", k.switch, "", { text: true, wide: true })}
					{@render tile("Actuation point", k.actuation, "mm")}
					{#if mode === "single"}
						{@render tile("Rapid trigger", k.rt_press, "mm", { hot: true })}
					{:else if mode === "split"}
						{@render tile("RT press", k.rt_press, "mm", { hot: true })}
						{@render tile("RT release", k.rt_release, "mm", { hot: true })}
					{/if}
				</div>
			{:else if id === "tablet" && setup.tablet}
				{@const t = setup.tablet}
				{#snippet tabletInfo()}
					<div class={TILES}>
						{@render tile("Area", pair(t.area_w, t.area_h), "mm", { text: true })}
						{@render tile("Rotation", t.rotation, "°")}
					</div>
				{/snippet}
				{#if shape === "tall"}
					<!-- Mouse + Monitor set the height; the diagram takes what's left. -->
					{@render tabletInfo()}
					<TabletDiagram tablet={t} class="min-h-0 flex-1 basis-0 max-md:h-50 max-md:flex-none" />
					<FilterChips filters={t.filters ?? []} />
				{:else}
					<div class="flex flex-col gap-3 md:grid md:grid-cols-[1fr_auto]">
						<div class="flex min-w-0 flex-col gap-3">
							{@render tabletInfo()}
							<FilterChips filters={t.filters ?? []} />
						</div>
						<!-- Width hugs the drawing (+ p-3). -->
						<TabletDiagram
							tablet={t}
							class="h-50 md:h-49 md:w-(--w)"
							--w="calc(172px * {diagramRatio(t)} + 24px)"
						/>
					</div>
				{/if}
			{:else if id === "mouse" && setup.mouse}
				{@const m = setup.mouse}
				<div class={TILES}>
					{@render tile("DPI", m.dpi)}
					{@render tile("Polling rate", m.polling_hz, "Hz")}
				</div>
			{:else if id === "monitor" && setup.monitor}
				{@const m = setup.monitor}
				<div class={TILES}>
					{@render tile("Refresh rate", m.refresh_hz, "Hz")}
					{@render tile("Size", m.size_in, "in")}
					{@render tile("Resolution", pair(m.res_w, m.res_h), "", { text: true })}
				</div>
			{:else if id === "in_game" && setup.in_game}
				{@const g = setup.in_game}
				<div class={TILES}>
					{@render tile("Sensitivity", g.sensitivity, "×")}
					{@render tile("Raw input", onOff(g.raw_input))}
					{@render tile("Cursor size", g.cursor_size, "×")}
					{@render tile("Frame limiter", g.frame_limiter, "", { text: true, wide: true })}
					{@render tile("Audio offset", g.audio_offset_ms, "ms")}
				</div>
			{:else if id === "pc" && setup.pc}
				{@const pc = setup.pc}
				<dl class="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6 gap-y-4">
					{#each [["CPU", pc.cpu], ["GPU", pc.gpu], ["Motherboard", pc.motherboard], ["RAM", pc.ram], ["Cooler", pc.cooler]] as [label, value] (label)}
						{#if value}
							<div class="flex flex-col gap-1">
								<dt class="text-label text-text-muted">{label}</dt>
								<dd class="text-body-strong break-words">{value}</dd>
							</div>
						{/if}
					{/each}
					{#if pc.storage?.length}
						<div class="flex flex-col gap-1">
							<dt class="text-label text-text-muted">Storage</dt>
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
	{/each}
</div>
