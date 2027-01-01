<script lang="ts">
	import { prefersReducedMotion } from "@brskins/ui/motion";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { cn } from "@brskins/ui/utils";
	import { expoOut } from "svelte/easing";
	import type { TransitionConfig } from "svelte/transition";
	import { t } from "$lib/i18n/t.svelte";
	import { humanize, type OtdFilter } from "$lib/setup/otd";
	import SwitchField from "./switch-field.svelte";
	import UnitInput from "./unit-input.svelte";
	import { KNOWN_FILTERS, knownFilter, type KnownFilter } from "../known-filters";

	let { filters = $bindable([]) }: { filters: OtdFilter[] } = $props();
	const listId = $props.id();

	// Motion reads the site's tokens, so it follows the theme generator's speeds.
	function token(name: string, fallback: number): number {
		const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
		const n = parseFloat(value);
		if (Number.isNaN(n)) return fallback;
		return value.endsWith("ms") ? n : n * 1000;
	}

	// A row opens up its own height (and the list gap before it), so everything below glides
	// instead of jumping. `expoOut` is the site curve, cubic-bezier(0.16, 1, 0.3, 1).
	function fold(node: HTMLElement, { out = false } = {}): TransitionConfig {
		const height = node.offsetHeight;
		const gap = parseFloat(getComputedStyle(node.parentElement!).rowGap) || 0;
		const duration = token(out ? "--duration-base" : "--duration-slow", 200);
		if (prefersReducedMotion()) return { duration, css: (t) => `opacity: ${t}` };
		return {
			duration,
			easing: expoOut,
			css: (t, u) =>
				`overflow: hidden; height: ${t * height}px; margin-block-start: ${-u * gap}px;` +
				`opacity: ${Math.min(1, t * 1.6)};`
		};
	}

	let openIndex = $state<number | null>(null);

	const nameOf = (f: OtdFilter) => knownFilter(f.path)?.name ?? (f.path ? humanize(f.path) : "");
	const valueText = (v: string) =>
		v === "true" ? t("public.setup.on") : v === "false" ? t("public.setup.off") : v;

	function summary(f: OtdFilter): string {
		const known = knownFilter(f.path);
		const parts = f.settings
			.filter((s) => s.property)
			.map((s) => {
				const field = known?.fields.find((k) => k.property === s.property);
				const label = field?.label ?? humanize(s.property);
				return `${label} ${valueText(s.value)}${field?.unit ? ` ${field.unit}` : ""}`;
			});
		if (!parts.length) return t("public.setup.no_settings");
		return parts.slice(0, 3).join(" · ") + (parts.length > 3 ? ` · +${parts.length - 3}` : "");
	}

	function addKnown(k: KnownFilter) {
		filters.push({
			path: k.path,
			settings: k.fields.map((f) => ({ property: f.property, value: f.default }))
		});
		openIndex = filters.length - 1;
	}

	function addCustom() {
		filters.push({ path: "", settings: [{ property: "", value: "" }] });
		openIndex = filters.length - 1;
	}

	function remove(i: number) {
		filters.splice(i, 1);
		if (openIndex === i) openIndex = null;
		else if (openIndex !== null && openIndex > i) openIndex--;
	}

	const used = $derived(new Set(filters.map((f) => f.path)));
</script>

<div class="flex flex-col gap-2">
	{#if filters.length === 0}
		<p
			class="rounded-md border border-dashed border-layer-4 px-3 py-4 text-center text-body text-text-muted"
		>
			{t("profile.filters.empty")}
		</p>
	{/if}

	{#each filters as filter, i (filter)}
		{@const known = knownFilter(filter.path)}
		{@const open = openIndex === i}
		{@const name = nameOf(filter) || t("profile.filters.untitled")}
		{@const toggle = () => (openIndex = open ? null : i)}
		<div
			in:fold
			out:fold={{ out: true }}
			class={cn(
				"rounded-md bg-layer-2 transition-shadow duration-slow",
				open && "ring-1 ring-layer-4"
			)}
		>
			<div class="filter-head flex items-stretch" data-open={open || undefined}>
				<!-- One button for everything but Remove, so there's no dead spot between the texts.
				     Closed, a long name stays on one line and fades out, so the row keeps its height.
				     Open, it wraps in full. -->
				<button
					type="button"
					aria-label={name}
					aria-expanded={open}
					aria-describedby={open ? undefined : `${listId}-summary-${i}`}
					onclick={toggle}
					class="group/toggle flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md py-2 pr-2 pl-3 text-start focus-visible:outline-2 focus-visible:outline-accent-color"
				>
					<span class="flex min-w-0 flex-1 flex-col">
						<span
							data-filter-name
							class={cn(
								"overflow-hidden text-body-strong",
								open ? "break-words" : "fade whitespace-nowrap"
							)}
						>
							{name}
						</span>
						<span id="{listId}-summary-{i}" class="summary-fold">
							<span
								class="block overflow-hidden fade text-caption whitespace-nowrap text-text-muted"
							>
								{summary(filter)}
							</span>
						</span>
					</span>
					<Icon
						name="chevron-down"
						class="chevron size-4 shrink-0 text-text-muted group-hover/toggle:text-text"
					/>
				</button>
				<Button
					variant="ghost"
					size="icon-sm"
					class="mr-1 self-center"
					aria-label={nameOf(filter)
						? t("profile.filters.remove", { name: nameOf(filter) })
						: t("profile.filters.remove_untitled")}
					onclick={() => remove(i)}
				>
					<Icon name="trash-2" class="size-4" />
				</Button>
			</div>

			<div class="filter-fold" data-open={open || undefined} inert={!open}>
				<div>
					<div class="filter-body flex flex-col gap-3 px-3 pt-1 pb-3">
						{#if known}
							<p class="text-caption text-text-muted">{t(known.blurb)}</p>
							<div class="grid grid-cols-2 gap-3 @lg:grid-cols-3">
								{#each filter.settings as setting (setting.property)}
									{@const field = known.fields.find((k) => k.property === setting.property)}
									{@const id = `f${i}-${setting.property}`}
									{#if field?.kind === "bool"}
										<SwitchField
											{id}
											label={field.label}
											bind:checked={
												() => setting.value === "true",
												(on) => (setting.value = on ? "true" : "false")
											}
										/>
									{:else}
										<div class="flex flex-col gap-2">
											<label for={id} class="text-label">
												{field?.label ?? humanize(setting.property)}
											</label>
											<UnitInput
												{id}
												inputmode="decimal"
												unit={field?.unit}
												class="bg-layer-3"
												bind:value={setting.value}
											/>
										</div>
									{/if}
								{/each}
							</div>
						{:else}
							<div class="flex flex-col gap-2">
								<label for="f{i}-name" class="text-label">{t("profile.filters.name")}</label>
								<Input
									id="f{i}-name"
									placeholder={t("profile.filters.name_placeholder")}
									maxlength={100}
									class="bg-layer-3"
									bind:value={filter.path}
								/>
							</div>
							<div class="flex flex-col gap-2">
								<div class="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] gap-2">
									<span class="text-label">{t("profile.filters.setting")}</span>
									<span class="text-label">{t("profile.filters.value")}</span>
									<span class="w-8"></span>
									{#each filter.settings as setting, j (j)}
										<Input
											aria-label={t("profile.filters.setting_name", { n: j + 1 })}
											placeholder="Latency"
											maxlength={60}
											class="bg-layer-3"
											bind:value={setting.property}
										/>
										<Input
											aria-label={t("profile.filters.setting_value", { n: j + 1 })}
											placeholder="2"
											maxlength={60}
											class="bg-layer-3"
											bind:value={setting.value}
										/>
										<Button
											variant="ghost"
											size="icon-sm"
											class="self-center"
											aria-label={t("profile.filters.setting_remove", { n: j + 1 })}
											onclick={() => filter.settings.splice(j, 1)}
										>
											<Icon name="x" class="size-4" />
										</Button>
									{/each}
								</div>
								<Button
									variant="ghost"
									size="sm"
									class="self-start"
									onclick={() => filter.settings.push({ property: "", value: "" })}
								>
									<Icon name="plus" class="size-4" />
									{t("profile.filters.add_setting")}
								</Button>
							</div>
						{/if}
					</div>
				</div>
			</div>
		</div>
	{/each}

	<DropdownMenu.Root>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button {...props} variant="secondary" class="self-start">
					<Icon name="plus" class="size-4" />
					{t("profile.filters.add")}
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="start" class="w-80">
			{#each KNOWN_FILTERS as k (k.path)}
				<DropdownMenu.Item disabled={used.has(k.path)} onSelect={() => addKnown(k)}>
					<span class="flex min-w-0 flex-1 flex-col">
						<span class="text-body-strong">{k.name}</span>
						<span class="overflow-hidden fade text-caption whitespace-nowrap text-text-muted">
							{t(k.blurb)}
						</span>
					</span>
				</DropdownMenu.Item>
			{/each}
			<DropdownMenu.Separator />
			<DropdownMenu.Item onSelect={addCustom}>
				<Icon name="pencil-line" class="size-4" />
				{t("profile.filters.custom")}
			</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>

<style>
	/* Opening a filter, like the profile's Links card: the panel grows from 0fr to 1fr rows (the
	   height animates without measuring it) while its fields settle in reading order, 20ms apart,
	   capped at 120ms. Closing is quicker and has no stagger. Site speed and curve tokens. */
	.filter-fold {
		display: grid;
		grid-template-rows: 0fr;
		transition: grid-template-rows var(--duration-base) var(--ease-out);
	}
	.filter-fold[data-open] {
		grid-template-rows: 1fr;
		transition-duration: var(--duration-slow);
	}
	.filter-fold > div {
		min-height: 0;
		overflow: hidden;
	}

	.filter-body > :global(*),
	.filter-body > .grid > :global(*) {
		opacity: 0;
		translate: 0 -4px;
		transition:
			opacity var(--duration-fast) var(--ease-out),
			translate var(--duration-fast) var(--ease-out);
	}
	[data-open] .filter-body > :global(*),
	[data-open] .filter-body > .grid > :global(*) {
		opacity: 1;
		translate: 0 0;
		transition-duration: var(--duration-slow);
		transition-delay: 40ms;
	}
	[data-open] .filter-body > .grid > :global(:nth-child(2)) {
		transition-delay: 60ms;
	}
	[data-open] .filter-body > .grid > :global(:nth-child(3)) {
		transition-delay: 80ms;
	}
	[data-open] .filter-body > .grid > :global(:nth-child(4)) {
		transition-delay: 100ms;
	}
	[data-open] .filter-body > .grid > :global(:nth-child(5)) {
		transition-delay: 120ms;
	}
	[data-open] .filter-body > .grid > :global(:nth-child(n + 6)) {
		transition-delay: 140ms;
	}

	/* The header tightens as the panel opens: the summary line folds away with it, and the chevron
	   turns to point up (like the profile's Links card). */
	.summary-fold {
		display: grid;
		grid-template-rows: 1fr;
		transition:
			grid-template-rows var(--duration-slow) var(--ease-out),
			opacity var(--duration-fast) var(--ease-out);
	}
	.summary-fold > span {
		min-height: 0;
		overflow: hidden;
	}
	.filter-head[data-open] .summary-fold {
		grid-template-rows: 0fr;
		opacity: 0;
	}
	.filter-head :global(.chevron) {
		transition: rotate var(--duration-slow) var(--ease-out);
	}
	.filter-head[data-open] :global(.chevron) {
		rotate: 180deg;
	}

	/* Reduced motion: no growing or sliding; the panel opens at once and its fields just fade. */
	:global(:where(html[data-reduced-motion])) .filter-fold,
	:global(:where(html[data-reduced-motion])) .summary-fold,
	:global(:where(html[data-reduced-motion])) .filter-head :global(.chevron) {
		transition: none;
	}
	:global(:where(html[data-reduced-motion])) .filter-body > :global(*),
	:global(:where(html[data-reduced-motion])) .filter-body > .grid > :global(*) {
		translate: none;
		transition-property: opacity;
		transition-delay: 0s;
	}
</style>
