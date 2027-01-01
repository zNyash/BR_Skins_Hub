<script lang="ts">
	import { locale, t } from "$lib/i18n/t.svelte";
	import { formatUpdateDate } from "$lib/changelog";
	import type { ChangelogLine, DatedUpdate } from "$lib/changelog/types";
	import { useCopyLink } from "$lib/copy-link.svelte";
	import { resolve } from "$app/paths";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";

	let { update }: { update: DatedUpdate } = $props();
	const clipboard = useCopyLink();
</script>

{#snippet lineLink(link: NonNullable<ChangelogLine["link"]>)}
	{#if link.href.startsWith("https://")}
		<a
			href={link.href}
			target="_blank"
			rel="external noopener"
			class="ml-1 text-accent-color hover:underline focus-visible:outline-2 focus-visible:outline-accent-color"
			>{link.label[locale()]}</a
		>
	{:else}
		<a
			href={resolve(link.href as "/")}
			class="ml-1 text-accent-color hover:underline focus-visible:outline-2 focus-visible:outline-accent-color"
			>{link.label[locale()]}</a
		>
	{/if}
{/snippet}

<article id={update.date} class="flex scroll-mt-16 flex-col gap-3">
	<div class="flex items-center justify-between gap-4">
		<time datetime={update.date} class="text-caption text-text-muted">
			{formatUpdateDate(update.date, locale())}
		</time>
		<Button
			variant="secondary"
			size="icon"
			class={[
				"shrink-0 pointer-coarse:size-11",
				clipboard.copied && "bg-success/20 text-success hover:bg-success/20"
			]}
			aria-label={t("public.changelog.copy_link", { title: update.title[locale()] })}
			onclick={() => clipboard.copy(`${window.location.origin}/changelog#${update.date}`)}
		>
			<Icon name={clipboard.copied ? "check" : "link"} class="size-4" />
		</Button>
	</div>

	<h2 class="text-section-title">{update.title[locale()]}</h2>

	{#if update.image}
		<img
			src={update.image.src}
			width={update.image.width}
			height={update.image.height}
			alt={update.image.alt[locale()]}
			loading="lazy"
			class="h-auto w-full rounded-md"
		/>
	{/if}

	<ul class="flex list-disc flex-col gap-2 pl-4 marker:text-text-muted">
		{#each update.lines as line, index (index)}
			<li class="text-body text-text-muted">
				{line.text[locale()]}
				{#if line.link}
					{@render lineLink(line.link)}
				{/if}
			</li>
		{/each}
	</ul>

	{#if update.under_the_hood?.length}
		<details class="group rounded-md bg-layer-1">
			<summary
				class="flex cursor-pointer list-none items-center gap-2 rounded-md px-3 py-2 text-body text-text-muted hover:text-text"
			>
				<Icon
					name="chevron-right"
					class="size-4 transition-transform duration-fast group-open:rotate-90"
				/>
				{t("public.changelog.under_the_hood")}
			</summary>
			<ul class="flex list-disc flex-col gap-2 pt-1 pr-3 pb-3 pl-7">
				{#each update.under_the_hood as line, index (index)}
					<li class="text-body text-text-muted">
						{line.text[locale()]}
						{#if line.link}
							{@render lineLink(line.link)}
						{/if}
					</li>
				{/each}
			</ul>
		</details>
	{/if}
</article>
