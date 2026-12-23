<script lang="ts">
	import { FLAG_CODES, OSU_ICONS } from "$lib/bio/osu-icons";
	import { t } from "$lib/i18n/t.svelte";
	import { searchIcons } from "$lib/icon-search";
	import { Icon } from "@brskins/ui/icon";
	import { LucideIcon, loadLucide, lucide } from "@brskins/ui/lucide-icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Popover from "@brskins/ui/primitives/popover";

	let { onInsert }: { onInsert: (text: string) => void } = $props();

	const OSU_NAMES = [...Object.keys(OSU_ICONS), ...FLAG_CODES.map((c) => `flag-${c}`)];

	let open = $state(false);
	let query = $state("");
	const osu = $derived(searchIcons(OSU_NAMES, query, 48));
	const site = $derived(searchIcons(lucide.names, query, 120));

	const cell =
		"grid aspect-square place-items-center rounded-sm text-text-muted hover:bg-layer-3 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color";
</script>

{#snippet grid(names: string[])}
	<div class="grid grid-cols-8 gap-1">
		{#each names as name (name)}
			<button
				type="button"
				title={name}
				aria-label={t("profile.bio_editor.insert_icon", { name })}
				class={cell}
				onclick={() => onInsert(`[icon=${name}]`)}
			>
				{#if OSU_ICONS[name]}
					<svg class="size-4" viewBox="0 0 24 24" aria-hidden="true">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own icon set -->
						{@html OSU_ICONS[name].body}
					</svg>
				{:else if name.startsWith("flag-")}
					<img src="/flags/{name.slice(5)}.svg" alt="" class="h-3 w-4 rounded-[2px]" />
				{:else}
					<LucideIcon {name} class="size-4" />
				{/if}
			</button>
		{/each}
	</div>
{/snippet}

<Popover.Root bind:open onOpenChange={(o) => o && loadLucide()}>
	<Popover.Trigger>
		{#snippet child({ props })}
			<Button {...props} variant="ghost" size="sm">
				<Icon name="smile-plus" />{t("profile.bio_editor.icons")}
			</Button>
		{/snippet}
	</Popover.Trigger>
	<Popover.Content align="start" class="flex w-80 flex-col gap-2 p-2">
		<!-- 16px on touch, or iOS zooms into the field. -->
		<Input
			bind:value={query}
			placeholder={t("profile.bio_editor.icons_search_placeholder")}
			aria-label={t("profile.bio_editor.icons_search")}
			class="[@media(pointer:coarse)]:text-base"
		/>
		<div class="flex max-h-72 flex-col gap-2 overflow-y-auto overscroll-contain">
			{#if osu.length}
				<h3 class="px-1 text-caption text-text-muted">{t("profile.bio_editor.icons_osu")}</h3>
				{@render grid(osu)}
			{/if}
			<h3 class="px-1 text-caption text-text-muted">{t("profile.bio_editor.icons_site")}</h3>
			{#if !lucide.names.length}
				<p class="px-2 py-4 text-center text-caption text-text-muted">
					{t("profile.bio_editor.icons_loading")}
				</p>
			{:else if !site.length && !osu.length}
				<p class="px-2 py-4 text-center text-caption text-text-muted">
					{t("profile.bio_editor.icons_none", { query })}
				</p>
			{:else}
				{@render grid(site)}
			{/if}
		</div>
		<a
			href="https://lucide.dev/icons"
			target="_blank"
			rel="noopener noreferrer"
			class="flex items-center gap-2 rounded-sm px-2 py-1 text-caption text-text-muted hover:bg-layer-3 hover:text-text"
		>
			<Icon name="external-link" class="size-3" />{t("profile.bio_editor.icons_more")}
		</a>
	</Popover.Content>
</Popover.Root>
