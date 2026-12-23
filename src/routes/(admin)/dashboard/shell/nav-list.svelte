<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import * as Accordion from "@brskins/ui/primitives/accordion";
	import { cn } from "@brskins/ui/utils";
	import {
		isTrailing,
		type GroupId,
		type NavEntry,
		type Section,
		type SectionId
	} from "../sections";
	import PendingPill from "./pending-pill.svelte";

	// The dashboard's pages: plain links, then folding groups (one open at a time). Shared by the
	// desktop rail (`dense`) and the phone drawer (44px rows). `compact`: the collapsed rail, icons
	// only, children hidden, counts turned into dots.
	let {
		tree,
		open = $bindable(""),
		dense = true,
		compact = false,
		counts = {},
		pending = {},
		onnavigate
	}: {
		tree: NavEntry[];
		open?: GroupId | "";
		dense?: boolean;
		compact?: boolean;
		counts?: Partial<Record<SectionId, number>>;
		pending?: Partial<Record<SectionId, number>>;
		onnavigate?: () => void;
	} = $props();

	const row = $derived(
		cn(
			"flex w-full items-center gap-4 rounded-md px-4 text-body whitespace-nowrap text-text-muted transition-colors duration-fast hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color",
			dense ? "h-9" : "h-11"
		)
	);
	const fade = $derived(
		cn(
			"transition-opacity ease-out motion-reduce:transition-none",
			compact ? "pointer-events-none opacity-0 duration-fast" : "opacity-100 delay-60 duration-base"
		)
	);

	const isActive = (s: Section) =>
		s.id === "home"
			? page.url.pathname === s.path || page.url.pathname === s.path + "/"
			: page.url.pathname === s.path || page.url.pathname.startsWith(s.path + "/");
	const href = (s: Section) => resolve(s.path as "/dashboard");
	const waiting = (sections: Section[]) => sections.reduce((n, s) => n + (pending[s.id] ?? 0), 0);
</script>

{#snippet link(s: Section, child: boolean)}
	{@const active = isActive(s)}
	<a
		href={href(s)}
		onclick={onnavigate}
		aria-current={active ? "page" : undefined}
		class={cn(
			row,
			child && (dense ? "h-8 pl-11" : "pl-11"),
			active && "bg-layer-3 text-accent-color hover:bg-layer-3 hover:text-accent-color"
		)}
	>
		{#if !child}
			<span class="relative flex shrink-0">
				<Icon name={s.icon} class="size-5" />
				{#if compact}<PendingPill count={pending[s.id] ?? 0} dot />{/if}
			</span>
		{/if}
		<span class={cn("flex-1 truncate", fade)}>{t(s.label)}</span>
		{#if counts[s.id] !== undefined}
			<span class={cn("text-caption tabular-nums", fade)}>{counts[s.id]}</span>
		{/if}
		{#if !compact}<PendingPill count={pending[s.id] ?? 0} />{/if}
	</a>
{/snippet}

<div class={cn("flex flex-col gap-0.5", compact && "[&_[data-slot=accordion-content]]:hidden")}>
	{#each tree as entry (entry.kind === "link" ? entry.section.id : entry.group.id)}
		{#if entry.kind === "link" && !isTrailing(entry.section.id)}
			{@render link(entry.section, false)}
		{/if}
	{/each}
	{#if tree.some((e) => e.kind === "group")}
		<div class="mx-1 my-1 h-px shrink-0 bg-layer-2"></div>
		<Accordion.Root type="single" bind:value={open} class="gap-0.5">
			{#each tree as entry (entry.kind === "link" ? entry.section.id : entry.group.id)}
				{#if entry.kind === "group"}
					{@const has = entry.sections.some(isActive)}
					{@const count = waiting(entry.sections)}
					<Accordion.Item value={entry.group.id}>
						<Accordion.Trigger class={cn(row, has && "text-text")} chevronClass={fade}>
							<span class="relative flex shrink-0">
								<Icon name={entry.group.icon} class="size-5" />
								{#if compact}<PendingPill {count} dot />{/if}
							</span>
							<span class={cn("flex-1 truncate", fade)}>{t(entry.group.label)}</span>
							{#if !compact && open !== entry.group.id}<PendingPill {count} />{/if}
						</Accordion.Trigger>
						<Accordion.Content
							class="relative flex flex-col gap-0.5 pt-0.5 before:absolute before:top-1 before:bottom-1 before:left-[25.5px] before:w-px before:bg-layer-3"
						>
							{#each entry.sections as s (s.id)}
								{@render link(s, true)}
							{/each}
						</Accordion.Content>
					</Accordion.Item>
				{/if}
			{/each}
		</Accordion.Root>
	{/if}
	{#if tree.some((e) => e.kind === "link" && isTrailing(e.section.id))}
		<div class="mx-1 my-1 h-px shrink-0 bg-layer-2"></div>
		{#each tree as entry (entry.kind === "link" ? entry.section.id : entry.group.id)}
			{#if entry.kind === "link" && isTrailing(entry.section.id)}
				{@render link(entry.section, false)}
			{/if}
		{/each}
	{/if}
</div>
