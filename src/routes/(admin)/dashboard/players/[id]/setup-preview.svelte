<script lang="ts">
	import type { TKey } from "$lib/i18n/dict";
	import { t } from "$lib/i18n/t.svelte";
	import {
		CLIENT_LABELS,
		STORAGE_LABELS,
		deviceImage,
		displaySetup,
		presentCards,
		rtMode,
		rtSingle,
		setupLayout,
		type CardId,
		type LinkedDevices,
		type Setup,
		type Shape
	} from "$lib/setup/setup";
	import { shapeTile, speedTile, tabletUsedTile } from "$lib/setup/tablet-tiles";
	import { cn } from "@brskins/ui/utils";
	import { FadeText } from "@brskins/ui/fade-text";
	import { Icon } from "@brskins/ui/icon";
	import { Badge, type BadgeVariant } from "@brskins/ui/primitives/badge";
	import FilterChips from "../../../../(public)/player/[osuId]/components/tablet-filter-chips.svelte";
	import SetupCard from "../../../../(public)/player/[osuId]/components/setup-card.svelte";
	import { CARD_INFO } from "$lib/setup/setup";
	import TabletDiagram from "../../../../(public)/player/[osuId]/components/tablet-diagram.svelte";
	import TabletFooter from "../../../../(public)/player/[osuId]/components/tablet-footer.svelte";

	// Tiles wrap and the last one in a row stretches, as on the profile.
	const TABLET_TILE = "flex-1 basis-32";

	// 35rem: the width at which the profile's panel goes to two columns.
	const SHAPE_CLASS: Record<Shape, string> = {
		full: "@min-[35rem]/setup:col-span-2",
		half: "",
		tall: "@min-[35rem]/setup:row-span-2"
	};

	const PC_ROWS = [
		["public.setup.os", "os"],
		["public.setup.cpu", "cpu"],
		["public.setup.gpu", "gpu"],
		["public.setup.motherboard", "motherboard"],
		["public.setup.ram", "ram"],
		["public.setup.cooler", "cooler"]
	] as const;

	const RT_BADGE = {
		enabled: { text: "public.setup.rt_enabled", variant: "accent" },
		unsupported: { text: "public.setup.rt_unsupported", variant: "soft" }
	} satisfies Record<string, { text: TKey; variant: BadgeVariant }>;

	/**
	 * A read-only copy of the profile's Setup tab (`setup-panel.svelte`) for the dashboard editor.
	 * Same cards and layout, but the breakpoints follow this preview's own width (`@container/setup`)
	 * instead of the viewport, so it reflows with the editor pane. Keep it in step with the panel.
	 */
	let { setup: stored, devices }: { setup: Setup; devices: LinkedDevices } = $props();

	const setup = $derived(displaySetup(stored, devices));
	const layout = $derived(setupLayout(presentCards(setup)));

	const withColor = (name: string, color?: string) => (color ? `${name} · ${color}` : name);

	const show = (value: string | number | undefined) =>
		value === undefined || value === "" ? "–" : String(value);
	const pair = (a?: number, b?: number) =>
		a !== undefined && b !== undefined ? `${a} × ${b}` : undefined;
	const onOff = (on?: boolean) =>
		on === undefined ? undefined : on ? t("public.setup.on") : t("public.setup.off");
</script>

{#snippet tile(
	label: TKey,
	value: string | number | undefined,
	unit = "",
	opts: { small?: boolean; hot?: boolean; class?: string; caption?: string } = {}
)}
	<div
		class={cn(
			"flex min-h-18 min-w-0 flex-col justify-between gap-2 rounded-md bg-layer-2 p-3",
			opts.class
		)}
	>
		<span class="text-label trim text-text-muted">{t(label)}</span>
		<FadeText
			text={show(value)}
			class={cn(
				"trim",
				opts.small ? "text-card-title" : "text-value-lg",
				opts.hot && value !== undefined && "text-accent-color"
			)}
		>
			{#if unit && value !== undefined}
				<span class="text-caption text-text-muted">&nbsp;{unit}</span>
			{/if}
		</FadeText>
		{#if opts.caption}
			<span class="text-caption text-text-muted">{opts.caption}</span>
		{/if}
	</div>
{/snippet}

{#snippet model(id: CardId, name: string | undefined, image?: string)}
	<div class="flex min-w-0 items-center gap-3 rounded-md bg-layer-2 p-2">
		<span
			class="flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-md bg-layer-3 text-text-muted"
			aria-hidden="true"
		>
			{#if image}
				<img src={image} alt="" class="size-full object-contain" />
			{:else}
				<Icon name={CARD_INFO[id].icon} class="size-6" />
			{/if}
		</span>
		<FadeText text={name || t("dashboard.unknown")} class="flex-1 text-card-title trim" />
	</div>
{/snippet}

<div class="@container/setup">
	<div class="grid grid-cols-1 gap-4 @min-[35rem]/setup:grid-cols-2">
		{#each layout as { id, shape } (id)}
			{@const info = CARD_INFO[id]}
			{#snippet clientBadge()}
				{#if setup.in_game?.client}
					<Badge variant="soft">{CLIENT_LABELS[setup.in_game.client]}</Badge>
				{/if}
			{/snippet}
			{#snippet rtBadge()}
				{@const rt = setup.keyboard?.rapid_trigger}
				<!-- Rapid trigger off is the usual case, so it gets no badge. -->
				{#if rt && rt !== "disabled"}
					<Badge variant={RT_BADGE[rt].variant}>{t(RT_BADGE[rt].text)}</Badge>
				{/if}
			{/snippet}
			<SetupCard
				title={t(info.title)}
				icon={info.icon}
				mainInput={setup.main_input === id && Boolean(setup[id])}
				badge={id === "keyboard" ? rtBadge : id === "in_game" ? clientBadge : undefined}
				class={SHAPE_CLASS[shape]}
			>
				{#if id === "keyboard" && setup.keyboard}
					{@const k = setup.keyboard}
					{@const mode = rtMode(k)}
					<div class="flex flex-col gap-3 @2xl:grid @2xl:grid-cols-[17.5rem_1fr]">
						<div class="flex min-w-0 flex-col gap-3 rounded-md bg-layer-2 p-3">
							<span
								class="relative flex min-h-30 flex-1 items-center justify-center overflow-hidden rounded-md bg-layer-3 text-text-muted @2xl:min-h-0"
								aria-hidden="true"
							>
								{#if deviceImage(devices.keyboard, k.color)}
									<img
										src={deviceImage(devices.keyboard, k.color)}
										alt=""
										class="absolute inset-0 size-full object-contain"
									/>
								{:else}
									<Icon name={CARD_INFO.keyboard.icon} class="size-8" />
								{/if}
							</span>
							<FadeText
								text={withColor(k.model || t("dashboard.unknown"), k.color)}
								class="text-section-title trim"
							/>
						</div>
						<div
							class={cn(
								"grid content-start gap-3",
								mode === "none" ? "grid-cols-1" : "grid-cols-2"
							)}
						>
							{@render tile("public.setup.switch", k.switch, "", { small: true })}
							{@render tile("public.setup.actuation", k.actuation, "mm")}
							{#if mode === "single"}
								{@render tile("public.setup.rapid_trigger", rtSingle(k), "mm", {
									hot: true,
									class: "col-span-2"
								})}
							{:else if mode === "split"}
								{@render tile("public.setup.rt_press", k.rt_press, "mm", { hot: true })}
								{@render tile("public.setup.rt_release", k.rt_release, "mm", { hot: true })}
							{/if}
						</div>
					</div>
				{:else if id === "tablet" && setup.tablet}
					{@const tab = setup.tablet}
					{#snippet tabletInfo()}
						{@render model(id, tab.model, devices.tablet?.image_url)}
						{@const used = tabletUsedTile(tab, t)}
						{@const speed = shape === "tall" ? null : speedTile(tab, setup.monitor, t)}
						{@const proportion = shape === "tall" ? null : shapeTile(tab, setup.monitor, t)}
						<div class="flex flex-wrap gap-3 empty:hidden">
							{#if tab.rotation}
								{@render tile("public.setup.rotation", tab.rotation, "°", { class: TABLET_TILE })}
							{/if}
							{#if used}
								{@render tile("public.setup.tablet_used", used.value, used.unit, {
									class: TABLET_TILE
								})}
							{/if}
							{#if speed}
								{@render tile("public.setup.speed", speed.value, "px/mm", {
									small: true,
									class: TABLET_TILE,
									caption: speed.caption
								})}
							{/if}
							{#if proportion}
								{@render tile("public.setup.shape", proportion.value, "", {
									class: TABLET_TILE,
									caption: proportion.caption
								})}
							{/if}
						</div>
					{/snippet}
					{#if shape === "tall"}
						{@render tabletInfo()}
						<TabletDiagram
							tablet={tab}
							class="h-50 flex-none @min-[35rem]/setup:h-auto @min-[35rem]/setup:min-h-0 @min-[35rem]/setup:flex-1 @min-[35rem]/setup:basis-0"
						/>
						<TabletFooter filters={tab.filters ?? []} speed={speedTile(tab, setup.monitor, t)} />
					{:else}
						{@render tabletInfo()}
						<TabletDiagram tablet={tab} class="h-50" />
						<FilterChips filters={tab.filters ?? []} />
					{/if}
				{:else if id === "mouse" && setup.mouse}
					{@const m = setup.mouse}
					{@render model(
						id,
						withColor(m.model || t("dashboard.unknown"), m.color),
						deviceImage(devices.mouse, m.color)
					)}
					<div class="grid grid-cols-2 gap-3">
						{@render tile("public.setup.dpi", m.dpi)}
						{@render tile("public.setup.polling_rate", m.polling_hz, "Hz")}
					</div>
				{:else if id === "monitor" && setup.monitor}
					{@const m = setup.monitor}
					{@render model(id, m.model, devices.monitor?.image_url)}
					<div class="grid grid-cols-[1fr_1fr_1.4fr] gap-3 @max-sm:grid-cols-2">
						{@render tile("public.setup.refresh_rate", m.refresh_hz, "Hz")}
						{@render tile("public.setup.size", m.size_in, t("public.setup.inches"))}
						{@render tile("public.setup.resolution", pair(m.res_w, m.res_h), "", {
							small: true,
							class: "@max-sm:col-span-2"
						})}
					</div>
				{:else if id === "in_game" && setup.in_game}
					{@const g = setup.in_game}
					{@const three = "col-span-2 @min-[40rem]:col-span-1"}
					{@const two = "col-span-3 @min-[40rem]:col-span-1"}
					<div class="grid grid-cols-6 gap-3 @min-[40rem]:grid-cols-5">
						{@render tile("public.setup.sensitivity", g.sensitivity, "×", { class: three })}
						{@render tile("public.setup.raw_input", onOff(g.raw_input), "", { class: three })}
						{@render tile("public.setup.cursor_size", g.cursor_size, "×", { class: three })}
						{@render tile("public.setup.frame_limiter", g.frame_limiter, "", {
							small: true,
							class: two
						})}
						{@render tile("public.setup.audio_offset", g.audio_offset_ms, "ms", { class: two })}
					</div>
				{:else if id === "pc" && setup.pc}
					{@const pc = setup.pc}
					<dl class="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6 gap-y-4">
						{#each PC_ROWS as [label, part] (label)}
							{@const value = pc[part]}
							<div class="flex flex-col gap-1">
								<dt class="text-label text-text-muted">{t(label)}</dt>
								<dd class="text-body-strong break-words">{show(value)}</dd>
							</div>
						{/each}
						<div class="flex flex-col gap-1">
							<dt class="text-label text-text-muted">{t("public.setup.storage")}</dt>
							{#each pc.storage ?? [] as drive, i (i)}
								<dd class="text-body-strong break-words">
									{STORAGE_LABELS[drive.kind]} · {drive.name}
								</dd>
							{:else}
								<dd class="text-body-strong">–</dd>
							{/each}
						</div>
					</dl>
				{/if}
			</SetupCard>
		{/each}
	</div>
</div>
