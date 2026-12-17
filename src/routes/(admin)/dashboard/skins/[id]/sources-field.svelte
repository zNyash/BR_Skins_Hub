<script lang="ts">
	import { MAX_SOURCES } from "$convex/lib/sources";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Badge } from "@brskins/ui/primitives/badge";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import { SORTABLE_GHOST_CLASS, moveItem, sortable } from "@brskins/ui/sortable";
	import { cn } from "@brskins/ui/utils";

	// The skin's download links in order; the first is the one the Download button uses.
	let { sources = $bindable(), id }: { sources: string[]; id: string } = $props();

	const field = "h-11 bg-layer-2 min-[900px]:h-9";
	const iconButton =
		"flex size-11 shrink-0 items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:text-text min-[900px]:size-8";

	const invalid = (url: string) => url.trim() !== "" && !URL.canParse(url.trim());

	// Always at least one row to type in.
	$effect.pre(() => {
		if (sources.length === 0) sources.push("");
	});
</script>

<div
	class="flex flex-col gap-2"
	use:sortable={{ onMove: (from, to) => (sources = moveItem(sources, from, to)) }}
>
	{#each sources, i (i)}
		<div data-sortable-item={i} class={cn("flex items-center gap-2", SORTABLE_GHOST_CLASS)}>
			{#if sources.length > 1}
				<span
					class="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center text-text-muted select-none"
					aria-hidden="true"
				>
					<Icon name="grip-vertical" class="size-4" />
				</span>
			{/if}
			<Input
				id={i === 0 ? id : undefined}
				type="url"
				class={cn(field, "flex-1")}
				aria-label={t("dashboard.skins.source_label", { n: i + 1 })}
				aria-invalid={invalid(sources[i])}
				bind:value={sources[i]}
			/>
			{#if i === 0 && sources.length > 1}
				<Badge class="rounded-sm">{t("dashboard.skins.main_source")}</Badge>
			{/if}
			{#if sources.length > 1}
				<button
					type="button"
					class={iconButton}
					aria-label={t("dashboard.skins.remove_source", { n: i + 1 })}
					onclick={() => sources.splice(i, 1)}
				>
					<Icon name="x" class="size-4" />
				</button>
			{/if}
		</div>
	{/each}
</div>
{#if sources.some(invalid)}
	<p class="text-caption text-error">{t("dashboard.skins.invalid_url")}</p>
{/if}
<Button
	type="button"
	variant="secondary"
	size="sm"
	class="self-start"
	disabled={sources.length >= MAX_SOURCES}
	onclick={() => sources.push("")}
>
	<Icon name="plus" class="size-4" />
	{t("dashboard.skins.add_source")}
</Button>
