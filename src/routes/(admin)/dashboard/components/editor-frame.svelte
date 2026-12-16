<script lang="ts">
	import type { Snippet } from "svelte";
	import { Icon } from "@brskins/ui/icon";
	import { t } from "$lib/i18n/t.svelte";
	import { Popover } from "@brskins/ui/popover";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Tabs from "@brskins/ui/primitives/tabs";
	import { openTab, useTabs } from "$lib/page-url.svelte";
	import { parseTab, type EditorTab } from "../editor-tab";

	let {
		title,
		subtitle,
		avatar,
		cover,
		menu,
		tabs,
		tab,
		actions,
		children
	}: {
		title: string;
		subtitle: string;
		avatar: Snippet;
		cover?: string;
		menu: {
			label: string;
			onSelect: () => void;
			destructive?: boolean;
			disabled?: boolean;
			hint?: string;
		}[];
		tabs?: { id: EditorTab; label: string }[];
		tab?: EditorTab;
		actions?: Snippet;
		children: Snippet;
	} = $props();

	// Remembers which cover failed, so a different item's cover still shows.
	let failedCover = $state<string | null>(null);

	useTabs((url) => parseTab(url.searchParams.get("tab")));

	function select(event: MouseEvent, onSelect: () => void) {
		(event.currentTarget as HTMLElement).closest<HTMLElement>("[popover]")?.hidePopover();
		onSelect();
	}
</script>

<section class="flex h-full flex-col overflow-hidden rounded-xl bg-layer-1">
	<header class="relative flex shrink-0 items-center gap-4 p-4">
		{#if cover && cover !== failedCover}
			<img
				src={cover}
				alt=""
				class="absolute inset-0 size-full object-cover opacity-30"
				style:mask-image="linear-gradient(180deg, #000, transparent)"
				onerror={() => (failedCover = cover)}
			/>
		{/if}
		<div class="relative shrink-0">{@render avatar()}</div>
		<div class="relative flex min-w-0 flex-1 flex-col gap-1">
			<h2 class="truncate text-card-title">{title}</h2>
			<div class="flex min-w-0 items-center gap-2 text-caption text-text-muted">
				<span class="truncate">{subtitle}</span>
				{@render actions?.()}
			</div>
		</div>
		<div class="relative flex shrink-0 items-center">
			<Popover hover={false} class="flex min-w-40 flex-col p-1">
				{#snippet trigger(props)}
					<Button {...props} variant="ghost" size="icon" aria-label={t("dashboard.more_actions")}>
						<Icon name="ellipsis" />
					</Button>
				{/snippet}
				{#each menu as item (item.label)}
					<button
						type="button"
						class="min-h-11 rounded-md px-3 text-left text-body hover:bg-layer-3 disabled:opacity-50 disabled:hover:bg-transparent min-[900px]:min-h-9 {item.destructive
							? 'text-error'
							: ''}"
						disabled={item.disabled}
						aria-describedby={item.hint ? `hint-${item.label}` : undefined}
						onclick={(e) => select(e, item.onSelect)}
					>
						{item.label}
					</button>
					<!-- Why it's disabled, written out: a tooltip on a disabled button never shows on touch. -->
					{#if item.hint}
						<p id="hint-{item.label}" class="max-w-60 px-3 pb-2 text-caption text-text-muted">
							{item.hint}
						</p>
					{/if}
				{/each}
			</Popover>
		</div>
	</header>

	{#if tabs}
		<!-- The bar always shows ?tab=: a click only navigates, so a blocked navigation doesn't move it. -->
		<Tabs.Root bind:value={() => tab ?? "", openTab} activationMode="manual" class="shrink-0 px-4">
			<Tabs.List
				aria-label={t("dashboard.editor_tabs")}
				class="no-scrollbar w-full overflow-x-auto"
			>
				{#each tabs as item (item.id)}
					<Tabs.Trigger value={item.id}>{item.label}</Tabs.Trigger>
				{/each}
			</Tabs.List>
		</Tabs.Root>
	{/if}

	<div class="min-h-0 flex-1 overflow-y-auto p-4">
		{@render children()}
	</div>
</section>
