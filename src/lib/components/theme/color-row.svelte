<script lang="ts">
	import type { Snippet } from "svelte";
	import type { Color } from "$lib/theme/model";
	import { swatchCss } from "$lib/theme/resolve";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";

	let {
		name,
		color,
		pageHue,
		value,
		selected = false,
		byHand = false,
		showFollow = true,
		onselect,
		trailing
	}: {
		name: string;
		color: Color;
		pageHue: number;
		/** The short value on the right ("L 75 · C .160"). */
		value: string;
		selected?: boolean;
		/** A layer set by hand over the curve: marked with a dot. */
		byHand?: boolean;
		showFollow?: boolean;
		onselect: (anchor: HTMLElement) => void;
		trailing?: Snippet;
	} = $props();
</script>

<div class={cn("flex items-center rounded-sm", selected ? "bg-layer-3" : "hover:bg-layer-2")}>
	<button
		type="button"
		aria-expanded={selected}
		class="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-sm px-2 text-left focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-accent-color min-[900px]:min-h-9"
		onclick={(event) => onselect(event.currentTarget)}
	>
		<span
			class="size-5 shrink-0 rounded-xs shadow-[inset_0_0_0_1px_var(--layer-5)]"
			style:background={swatchCss(color, pageHue)}
		></span>
		<span class="min-w-0 flex-1 truncate">{name}</span>
		{#if byHand}
			<span
				class="size-1.5 shrink-0 rounded-full bg-accent-color"
				title={t("theme.row.by_hand")}
				aria-label={t("theme.row.by_hand")}
			></span>
		{/if}
		<span class="shrink-0 text-caption text-text-muted tabular-nums">{value}</span>
		{#if showFollow}
			<Icon
				name={color.follow ? "link" : "unlink"}
				class={cn("size-3.5 shrink-0", color.follow ? "text-accent-color" : "text-text-muted")}
				aria-label={color.follow ? t("theme.picker.follow") : t("theme.picker.exact")}
			/>
		{/if}
	</button>
	{@render trailing?.()}
</div>
