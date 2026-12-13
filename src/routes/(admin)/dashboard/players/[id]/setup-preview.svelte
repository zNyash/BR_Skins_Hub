<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import {
		CLIENT_LABELS,
		STORAGE_LABELS,
		displaySetup,
		presentCards,
		diagramRatio,
		rtMode,
		rtSingle,
		setupLayout,
		type CardId,
		type LinkedDevices,
		type Setup,
		type Shape
	} from "$lib/setup/setup";
	import { cn } from "@brskins/ui/utils";
	import { FadeText } from "@brskins/ui/fade-text";
	import { Icon } from "@brskins/ui/icon";
	import { Badge, type BadgeVariant } from "@brskins/ui/primitives/badge";
	import FilterChips from "../../../../(public)/player/[osuId]/components/tablet-filter-chips.svelte";
	import SetupCard from "../../../../(public)/player/[osuId]/components/setup-card.svelte";
	import { CARD_INFO } from "$lib/setup/setup";
	import TabletDiagram from "../../../../(public)/player/[osuId]/components/tablet-diagram.svelte";

	// 35rem: the width at which the profile's panel goes to two columns.
	const SHAPE_CLASS: Record<Shape, string> = {
		full: "@min-[35rem]/setup:col-span-2",
		half: "",
		tall: "@min-[35rem]/setup:row-span-2"
	};

	const RT_BADGE = {
		enabled: { text: "Rapid trigger enabled", variant: "accent" },
		disabled: { text: "Rapid trigger disabled", variant: "soft" },
		unsupported: { text: "No rapid trigger", variant: "soft" }
	} satisfies Record<string, { text: string; variant: BadgeVariant }>;

	/**
	 * A read-only copy of the profile's Setup tab (`setup-panel.svelte`) for the dashboard editor.
	 * Same cards and layout, but the breakpoints follow this preview's own width (`@container/setup`)
	 * instead of the viewport, so it reflows with the editor pane. Keep it in step with the panel.
	 */
	let { setup: stored, devices }: { setup: Setup; devices: LinkedDevices } = $props();

	const setup = $derived(displaySetup(stored, devices));
	const layout = $derived(setupLayout(presentCards(setup)));

	const show = (value: string | number | undefined) =>
		value === undefined || value === "" ? "–" : String(value);
	const pair = (a?: number, b?: number) =>
		a !== undefined && b !== undefined ? `${a} × ${b}` : undefined;
	const onOff = (on?: boolean) => (on === undefined ? undefined : on ? "On" : "Off");
</script>

{#snippet tile(
	label: string,
	value: string | number | undefined,
	unit = "",
	opts: { small?: boolean; hot?: boolean; class?: string } = {}
)}
	<div
		class={cn(
			"flex h-18 min-w-0 flex-col justify-between gap-2 rounded-md bg-layer-2 p-3",
			opts.class
		)}
	>
		<span class="text-label trim text-text-muted">{label}</span>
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
		<FadeText text={name || "Unknown"} class="flex-1 text-card-title trim" />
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
				{#if rt}
					<Badge variant={RT_BADGE[rt].variant}>{RT_BADGE[rt].text}</Badge>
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
								{#if devices.keyboard?.image_url}
									<img
										src={devices.keyboard.image_url}
										alt=""
										class="absolute inset-0 size-full object-contain"
									/>
								{:else}
									<Icon name={CARD_INFO.keyboard.icon} class="size-8" />
								{/if}
							</span>
							<FadeText text={k.model || "Unknown"} class="text-section-title trim" />
						</div>
						<div
							class={cn(
								"grid content-start gap-3",
								mode === "none" ? "grid-cols-1" : "grid-cols-2"
							)}
						>
							{@render tile("Switch", k.switch, "", { small: true })}
							{@render tile("Actuation point", k.actuation, "mm")}
							{#if mode === "single"}
								{@render tile("Rapid trigger", rtSingle(k), "mm", {
									hot: true,
									class: "col-span-2"
								})}
							{:else if mode === "split"}
								{@render tile("Rapid trigger · press", k.rt_press, "mm", { hot: true })}
								{@render tile("Rapid trigger · release", k.rt_release, "mm", { hot: true })}
							{/if}
						</div>
					</div>
				{:else if id === "tablet" && setup.tablet}
					{@const t = setup.tablet}
					{#snippet tabletInfo()}
						{@render model(id, t.model, devices.tablet?.image_url)}
						<div class="grid grid-cols-[1.4fr_1fr] gap-3">
							{@render tile("Area", pair(t.area_w, t.area_h), "mm", { small: true })}
							{@render tile("Rotation", t.rotation, "°")}
						</div>
					{/snippet}
					{#if shape === "tall"}
						{@render tabletInfo()}
						<TabletDiagram
							tablet={t}
							class="h-50 flex-none @min-[35rem]/setup:h-auto @min-[35rem]/setup:min-h-0 @min-[35rem]/setup:flex-1 @min-[35rem]/setup:basis-0"
						/>
						<FilterChips filters={t.filters ?? []} />
					{:else}
						<div
							class="flex flex-col gap-3 @min-[35rem]/setup:grid @min-[35rem]/setup:grid-cols-[1fr_auto]"
						>
							<div class="flex min-w-0 flex-col gap-3">
								{@render tabletInfo()}
								<FilterChips filters={t.filters ?? []} />
							</div>
							<TabletDiagram
								tablet={t}
								class="h-50 @min-[35rem]/setup:h-49 @min-[35rem]/setup:w-(--w)"
								--w="calc(172px * {diagramRatio(t)} + 24px)"
							/>
						</div>
					{/if}
				{:else if id === "mouse" && setup.mouse}
					{@const m = setup.mouse}
					{@render model(id, m.model, devices.mouse?.image_url)}
					<div class="grid grid-cols-2 gap-3">
						{@render tile("DPI", m.dpi)}
						{@render tile("Polling rate", m.polling_hz, "Hz")}
					</div>
				{:else if id === "monitor" && setup.monitor}
					{@const m = setup.monitor}
					{@render model(id, m.model, devices.monitor?.image_url)}
					<div class="grid grid-cols-[1fr_1fr_1.4fr] gap-3 @max-sm:grid-cols-2">
						{@render tile("Refresh rate", m.refresh_hz, "Hz")}
						{@render tile("Size", m.size_in, "in")}
						{@render tile("Resolution", pair(m.res_w, m.res_h), "", {
							small: true,
							class: "@max-sm:col-span-2"
						})}
					</div>
				{:else if id === "in_game" && setup.in_game}
					{@const g = setup.in_game}
					{@const three = "col-span-2 @min-[40rem]:col-span-1"}
					{@const two = "col-span-3 @min-[40rem]:col-span-1"}
					<div class="grid grid-cols-6 gap-3 @min-[40rem]:grid-cols-5">
						{@render tile("Sensitivity", g.sensitivity, "×", { class: three })}
						{@render tile("Raw input", onOff(g.raw_input), "", { class: three })}
						{@render tile("Cursor size", g.cursor_size, "×", { class: three })}
						{@render tile("Frame limiter", g.frame_limiter, "", { small: true, class: two })}
						{@render tile("Audio offset", g.audio_offset_ms, "ms", { class: two })}
					</div>
				{:else if id === "pc" && setup.pc}
					{@const pc = setup.pc}
					<dl class="grid grid-cols-[repeat(auto-fill,minmax(11rem,1fr))] gap-x-6 gap-y-4">
						{#each [["Operating system", pc.os], ["CPU", pc.cpu], ["GPU", pc.gpu], ["Motherboard", pc.motherboard], ["RAM", pc.ram], ["Cooler", pc.cooler]] as [label, value] (label)}
							<div class="flex flex-col gap-1">
								<dt class="text-label text-text-muted">{label}</dt>
								<dd class="text-body-strong break-words">{show(value)}</dd>
							</div>
						{/each}
						<div class="flex flex-col gap-1">
							<dt class="text-label text-text-muted">Storage</dt>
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
