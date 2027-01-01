<script lang="ts">
	import type { Attachment } from "svelte/attachments";
	import { visibleChips, type Setup } from "$lib/setup/setup";
	import { t } from "$lib/i18n/t.svelte";
	import { cn } from "@brskins/ui/utils";
	import { FadeText } from "@brskins/ui/fade-text";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import { humanize } from "$lib/setup/otd";

	type Filter = NonNullable<NonNullable<Setup["tablet"]>["filters"]>[number];

	const GAP = 8;
	const CHIP =
		"flex h-7 shrink-0 items-center gap-1 rounded-md bg-layer-2 px-2 text-caption whitespace-nowrap";

	let { filters }: { filters: Filter[] } = $props();

	let count = $state(0);
	let selected = $state(0);

	const hidden = $derived(filters.slice(count));
	// "2 filters" when none fit beside it, "2 more filters" after the chips that did.
	const moreLabel = $derived(
		t(count ? "public.setup.more_filters" : "public.setup.filter_count", { count: hidden.length })
	);

	const settingText = (value: string) =>
		value === "true" ? t("public.setup.on") : value === "false" ? t("public.setup.off") : value;

	// Chip widths come from an invisible copy of the row that always shows every chip (plus the
	// longest "N more filters" label), so chips that are currently collapsed can still be measured.
	const fit: Attachment<HTMLElement> = (row) => {
		void filters;
		const measure = () => {
			const copy = row.querySelector<HTMLElement>("[data-measure]");
			if (!copy) return;
			const chips = [...copy.children] as HTMLElement[];
			const more = chips.pop();
			count = visibleChips(
				chips.map((chip) => chip.offsetWidth),
				row.clientWidth,
				more?.offsetWidth ?? 0,
				GAP
			);
		};
		const observer = new ResizeObserver(measure);
		observer.observe(row);
		// The copy changes size when the web font swaps in, even if the row doesn't.
		const copy = row.querySelector<HTMLElement>("[data-measure]");
		if (copy) observer.observe(copy);
		measure();
		return () => observer.disconnect();
	};
</script>

{#snippet chipBody(filter: Filter)}
	{humanize(filter.path)}
	{#if filter.settings.length}
		<Icon name="chevron-down" class="size-3 shrink-0 text-text-muted" />
	{/if}
{/snippet}

{#snippet details(filter: Filter)}
	<p class="mb-3 text-card-title trim break-words">{humanize(filter.path)}</p>
	{#if filter.settings.length}
		<dl class="grid grid-cols-2 gap-x-4 gap-y-2">
			{#each filter.settings as setting (setting.property)}
				<div class="flex min-w-0 flex-col gap-1">
					<dt class="text-label break-words text-text-muted">{humanize(setting.property)}</dt>
					<dd class="text-body-strong break-words">{settingText(setting.value)}</dd>
				</div>
			{/each}
		</dl>
	{:else}
		<p class="text-body text-text-muted">{t("public.setup.no_settings")}</p>
	{/if}
{/snippet}

{#if filters.length === 0}
	<div class="flex h-7 items-center">
		<span class="text-body trim text-text-muted">{t("public.setup.no_filters")}</span>
	</div>
{:else}
	<!-- No overflow clip on the row: it would cut the chips' popover-trigger outline. Only the
	     measuring copy (wider than the row) is clipped, by its own box. -->
	<div {@attach fit} class="relative flex h-7 min-w-0 items-center gap-2">
		<div aria-hidden="true" class="pointer-events-none invisible absolute inset-0 overflow-hidden">
			<div data-measure inert class="flex w-max gap-2">
				{#each filters as filter, i (i)}
					<span class={CHIP}>{@render chipBody(filter)}</span>
				{/each}
				<span class={CHIP}>
					{t("public.setup.more_filters", { count: filters.length })}
					<Icon name="chevron-down" class="size-3 shrink-0" />
				</span>
			</div>
		</div>

		{#each filters.slice(0, count) as filter, i (i)}
			{#if filter.settings.length}
				<Popover motion="fade" class="max-h-90 w-72 overflow-auto p-3">
					{#snippet trigger(props)}
						<button {...props} type="button" class={cn(CHIP, "popover-trigger hover:bg-layer-3")}>
							{@render chipBody(filter)}
						</button>
					{/snippet}
					{@render details(filter)}
				</Popover>
			{:else}
				<span class={CHIP}>{@render chipBody(filter)}</span>
			{/if}
		{/each}

		{#if hidden.length}
			<Popover
				motion="fade"
				class={cn(
					"max-h-90 max-w-[calc(100vw-1rem)] ring ring-layer-3",
					hidden.length > 1
						? "w-120 grid-cols-[11rem_1fr] overflow-hidden open:grid max-[480px]:grid-cols-1"
						: "w-72 overflow-auto p-3"
				)}
				onopen={() => (selected = 0)}
			>
				{#snippet trigger(props)}
					<button {...props} type="button" class={cn(CHIP, "text-text-muted hover:bg-layer-3")}>
						{moreLabel}
						<Icon name="chevron-down" class="size-3 shrink-0" />
					</button>
				{/snippet}
				{#if hidden.length > 1}
					<div
						role="tablist"
						aria-orientation="vertical"
						class="flex flex-col gap-1 overflow-auto bg-layer-1 p-2 max-[480px]:flex-row"
					>
						{#each hidden as filter, i (i)}
							<!-- The hover handler is on a wrapper: FadeText's popover takes the button's own. -->
							<div
								role="presentation"
								class="min-w-0 shrink-0 max-[480px]:max-w-44"
								onpointerenter={() => (selected = i)}
							>
								<!-- A cut-off name fades out and shows in full on hover. `class` also lands on
								     the inner text, so the box styles are for the button only. -->
								<FadeText
									text={humanize(filter.path)}
									role="tab"
									aria-selected={selected === i}
									class={cn(
										"w-full text-start text-body text-text-muted hover:no-underline [button&]:rounded-md [button&]:p-2",
										selected === i && "text-text [button&]:bg-layer-3"
									)}
									onclick={() => (selected = i)}
								/>
							</div>
						{/each}
					</div>
					<div role="tabpanel" class="min-w-0 overflow-auto p-3">
						{@render details(hidden[selected] ?? hidden[0])}
					</div>
				{:else}
					{@render details(hidden[0])}
				{/if}
			</Popover>
		{/if}
	</div>
{/if}
