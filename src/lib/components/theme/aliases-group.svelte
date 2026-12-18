<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Select from "@brskins/ui/primitives/select";
	import { swatchCss, tokenAt } from "$lib/theme/resolve";
	import { fmtH, formatOklch } from "$lib/theme/color";
	import {
		ALIAS_NAMES,
		PALETTE_NAMES,
		type AliasName,
		type PaletteName,
		type Theme,
		type Token
	} from "$lib/theme/model";
	import ColorInput from "./color-input.svelte";
	import TokenEditor from "./token-editor.svelte";

	let {
		theme = $bindable(),
		palette,
		pageHue
	}: { theme: Theme; palette: Record<PaletteName, Token>; pageHue: number } = $props();

	const CUSTOM = "custom";
	const FIRST = 6;
	let showAll = $state(false);
	const shown = $derived(showAll ? ALIAS_NAMES : ALIAS_NAMES.slice(0, FIRST));

	const targetOf = (name: AliasName) => {
		const value = theme.aliases[name];
		return "ref" in value ? palette[value.ref] : value.custom;
	};

	// Custom starts as a hand-picked copy of what the alias shows now.
	function select(name: AliasName, next: string) {
		if (!next) return;
		if (next !== CUSTOM) {
			theme.aliases[name] = { ref: next as PaletteName };
			return;
		}
		if ("custom" in theme.aliases[name]) return;
		const { l, c, h, alpha } = tokenAt(targetOf(name), pageHue);
		theme.aliases[name] = { custom: { kind: "manual", css: formatOklch(l, c, fmtH(h), alpha) } };
	}
</script>

<div class="flex flex-col gap-1">
	{#each shown as name (name)}
		{@const value = theme.aliases[name]}
		<div class="flex flex-col gap-2">
			<div class="flex min-h-11 items-center gap-3 min-[900px]:min-h-10">
				<span class="min-w-0 flex-1 truncate">{name}</span>
				<span
					class="size-4 shrink-0 rounded-xs shadow-[inset_0_0_0_1px_var(--layer-4)]"
					style:background={swatchCss(targetOf(name), pageHue)}
				></span>
				<Select.Root
					type="single"
					bind:value={() => ("ref" in value ? value.ref : CUSTOM), (next) => select(name, next)}
				>
					<Select.Trigger
						aria-label={t("dashboard.theme.maps_to", { name })}
						class="h-11 w-40 bg-layer-2 hover:bg-layer-3 data-[state=open]:bg-layer-3 min-[900px]:h-8"
					>
						{"ref" in value ? value.ref : t("dashboard.theme.custom")}
					</Select.Trigger>
					<Select.Content>
						{#each PALETTE_NAMES as option (option)}
							<Select.Item value={option}>{option}</Select.Item>
						{/each}
						<Select.Item value={CUSTOM}>{t("dashboard.theme.custom")}</Select.Item>
					</Select.Content>
				</Select.Root>
			</div>
			{#if "custom" in value}
				<div class="rounded-sm p-2 shadow-[inset_0_0_0_1px_var(--layer-3)]">
					{#if value.custom.kind === "manual"}
						<ColorInput bind:css={value.custom.css} label={name} />
					{:else}
						<!-- A derived custom color only comes from imported JSON; keep it editable. -->
						<TokenEditor bind:token={value.custom} {name} {pageHue} />
					{/if}
				</div>
			{/if}
		</div>
	{/each}
</div>
<Button
	variant="ghost"
	size="sm"
	class="h-11 self-start min-[900px]:h-8"
	aria-expanded={showAll}
	onclick={() => (showAll = !showAll)}
>
	{showAll
		? t("dashboard.theme.show_fewer")
		: t("dashboard.theme.show_all", { count: ALIAS_NAMES.length })}
</Button>
