<script lang="ts">
	import { formatBytes } from "$lib/bytes";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { ButtonGroup, ButtonGroupSeparator } from "@brskins/ui/primitives/button-group";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { cn } from "@brskins/ui/utils";

	type Source = { url: string; size?: number; name: string; in_place: boolean };

	// The first source is the main one. With several, the arrow opens all of them.
	let {
		sources,
		onDownload,
		drops = 0,
		class: className = ""
	}: {
		sources: Source[];
		onDownload: () => void;
		/** Bumped by the page on each download, to restart the arrow's drop animation. */
		drops?: number;
		class?: string;
	} = $props();

	const main = $derived(sources[0]);
	const target = (s: Source) => (s.in_place ? undefined : "_blank");
</script>

{#snippet mainButton(classes: string)}
	<Button href={main.url} onclick={onDownload} target={target(main)} class={classes}>
		{#key drops}
			<Icon name="download" class="size-4 {drops > 0 ? 'download-drop' : ''}" />
		{/key}
		{t("public.skin.download")}
		<!-- With several sources the menu shows each size; the split button has no room for it. -->
		{#if main.size && sources.length <= 1}
			<span class="font-normal tabular-nums opacity-80">· {formatBytes(main.size)}</span>
		{/if}
	</Button>
{/snippet}

{#if sources.length <= 1}
	{@render mainButton(className)}
{:else}
	<ButtonGroup class={cn("w-auto min-w-0", className)}>
		{@render mainButton("min-w-0 flex-1")}
		<!-- A clear split, so the arrow reads as its own button. -->
		<ButtonGroupSeparator class="my-0 w-0.5 bg-surface" />
		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button
						{...props}
						size="icon"
						aria-label={t("public.skin.more_sources")}
						class="brightness-90 hover:brightness-100"
					>
						<Icon name="chevron-down" class="size-4" />
					</Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="min-w-56">
				{#each sources as source, i (i)}
					<DropdownMenu.Item onSelect={onDownload}>
						{#snippet child({ props })}
							<!-- External download links, not app routes. -->
							<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
							<a {...props} href={source.url} target={target(source)}>
								<Icon name="download" class="size-4" />
								<span class="flex-1">{source.name}</span>
								{#if i === 0}
									<span class="text-caption text-text-muted">{t("public.skin.main_source")}</span>
								{/if}
								{#if source.size}
									<span class="text-caption text-text-muted tabular-nums"
										>{formatBytes(source.size)}</span
									>
								{/if}
							</a>
						{/snippet}
					</DropdownMenu.Item>
				{/each}
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	</ButtonGroup>
{/if}
