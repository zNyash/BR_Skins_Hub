<script lang="ts">
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import {
		STATUS_NAMES,
		type PaletteName,
		type StatusName,
		type Theme,
		type Token
	} from "../model";
	import { swatchCss } from "../resolve";
	import NumberInput from "./number-input.svelte";
	import TokenEditor from "./token-editor.svelte";

	let {
		theme = $bindable(),
		palette,
		pageHue
	}: { theme: Theme; palette: Record<PaletteName, Token>; pageHue: number } = $props();

	const onName = (name: StatusName) => `on-${name}` as PaletteName;

	// Unlinking starts from what the linked entry shows now, so nothing jumps.
	function toggleLink(name: StatusName) {
		const entry = theme.status[name];
		if (!entry.linked) {
			entry.linked = true;
			return;
		}
		entry.color = $state.snapshot(palette[name]);
		if (name !== "destructive") entry.on = $state.snapshot(palette[onName(name)]);
		entry.linked = false;
	}
</script>

<div class="flex flex-col gap-1">
	{#each STATUS_NAMES as name (name)}
		{@const entry = theme.status[name]}
		<div
			class={cn(
				"flex flex-col gap-3 rounded-sm",
				!entry.linked && "p-2 shadow-[inset_0_0_0_1px_var(--layer-3)]"
			)}
		>
			<div class="flex min-h-11 flex-wrap items-center gap-3 min-[900px]:min-h-10">
				<span
					class="size-6 shrink-0 rounded-sm"
					style:background={swatchCss(palette[name], pageHue)}
				></span>
				{#if name !== "destructive"}
					<span
						class="size-6 shrink-0 rounded-sm shadow-[inset_0_0_0_1px_var(--layer-3)]"
						style:background={swatchCss(palette[onName(name)], pageHue)}
					></span>
				{/if}
				<span class="min-w-0 flex-1 truncate">{name}</span>
				{#if entry.linked}
					<label class="flex items-center gap-2 text-caption text-text-muted">
						<span class="hidden min-[900px]:inline">hue</span>
						<NumberInput bind:value={entry.hue} label="{name} hue" min={0} max={360} wrap />
					</label>
				{/if}
				<Button
					variant="ghost"
					size="sm"
					class={cn("h-11 min-[900px]:h-8 min-[900px]:w-28", entry.linked && "text-accent-color")}
					aria-label="Link {name} to accent"
					aria-pressed={entry.linked}
					onclick={() => toggleLink(name)}
				>
					<Icon name={entry.linked ? "link" : "unlink"} class="size-4" />
					<span class="hidden min-[400px]:inline">{entry.linked ? "Linked" : "Unlinked"}</span>
				</Button>
			</div>
			{#if !entry.linked}
				<TokenEditor bind:token={entry.color} {name} {pageHue} />
				{#if entry.on}
					<TokenEditor
						bind:token={() => entry.on!, (t) => (entry.on = t)}
						name={onName(name)}
						{pageHue}
					/>
				{/if}
			{/if}
		</div>
	{/each}
</div>
