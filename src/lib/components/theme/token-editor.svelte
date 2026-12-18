<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { hueValue, swatchCss, tokenAt, tokenCss } from "$lib/theme/resolve";
	import { CHROMA_RANGE, type Token } from "$lib/theme/model";
	import ChromaControl from "./chroma-control.svelte";
	import ColorInput from "./color-input.svelte";
	import HueSourceControl from "./hue-source-control.svelte";
	import NumberInput from "./number-input.svelte";

	let {
		token = $bindable(),
		name,
		pageHue,
		showName = true
	}: { token: Token; name: string; pageHue: number; showName?: boolean } = $props();

	// Seeded with the current color and a numeric hue, so the swatch doesn't change.
	function handPick() {
		if (token.kind !== "derived") return;
		token = {
			kind: "manual",
			css: tokenCss({ ...token, hue: { kind: "fixed", deg: hueValue(token.hue, pageHue) } })
		};
	}

	function derive() {
		const { l, c, h, alpha } = tokenAt(token, pageHue);
		token = {
			kind: "derived",
			l: Number(l.toFixed(1)),
			chroma: { kind: "fixed", c: Math.min(CHROMA_RANGE[1], Number(c.toFixed(3))) },
			hue: { kind: "fixed", deg: Math.round(h) },
			...(alpha < 1 && { alpha: Number(alpha.toFixed(3)) })
		};
	}
</script>

<div class="flex flex-col gap-2">
	<div class="flex flex-wrap items-center gap-3">
		{#if showName}
			<span
				class="size-6 shrink-0 rounded-sm shadow-[inset_0_0_0_1px_var(--layer-3)]"
				style:background={swatchCss(token, pageHue)}
			></span>
			<span class="flex-1 text-body-strong whitespace-nowrap">{name}</span>
		{:else}
			<span class="flex-1"></span>
		{/if}
		{#if token.kind === "derived"}
			<label class="flex items-center gap-2 text-caption text-text-muted">
				L
				<NumberInput
					bind:value={token.l}
					label={t("dashboard.theme.color_lightness", { name })}
					min={0}
					max={100}
					step={0.5}
				/>
			</label>
			{#if token.alpha !== undefined}
				<label class="flex items-center gap-2 text-caption text-text-muted">
					α
					<NumberInput
						bind:value={token.alpha}
						label={t("dashboard.theme.color_alpha", { name })}
						min={0}
						max={1}
						step={0.05}
					/>
				</label>
			{/if}
			<Button variant="secondary" size="sm" class="h-11 min-[900px]:h-8" onclick={handPick}>
				{t("dashboard.theme.hand_picked")}
			</Button>
		{:else}
			<span class="rounded-xs bg-layer-3 px-2 text-caption font-medium text-accent-color">
				{t("dashboard.theme.hand_picked_tag")}
			</span>
			<Button variant="secondary" size="sm" class="h-11 min-[900px]:h-8" onclick={derive}>
				{t("dashboard.theme.derive")}
			</Button>
		{/if}
	</div>
	{#if token.kind === "derived"}
		<ChromaControl
			bind:value={token.chroma}
			l={token.l}
			label={t("dashboard.theme.color_chroma", { name })}
		/>
		<HueSourceControl
			bind:value={token.hue}
			{pageHue}
			label={t("dashboard.theme.color_hue", { name })}
		/>
	{:else}
		<ColorInput bind:css={token.css} label={name} />
	{/if}
</div>
