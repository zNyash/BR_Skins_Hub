<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import type { contrastReport } from "$lib/theme/contrast";
	import type { Color, PaletteName } from "$lib/theme/model";
	import { pathOfPalette, type ColorPath } from "$lib/theme/paths";
	import { swatchCss } from "$lib/theme/resolve";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";

	let {
		contrast,
		palette,
		pageHue,
		onopen,
		onclose
	}: {
		contrast: ReturnType<typeof contrastReport>;
		palette: Record<PaletteName, Color>;
		pageHue: number;
		/** A failing pair was clicked: open its text color. */
		onopen: (path: ColorPath) => void;
		onclose: () => void;
	} = $props();

	const failing = $derived(contrast.filter((row) => !row.pass));
</script>

<div class="flex w-full flex-col gap-2">
	<div class="flex items-center gap-2">
		<span class="min-w-0 flex-1 text-body-strong">{t("theme.panel.contrast_title")}</span>
		<Button
			variant="ghost"
			size="icon"
			class="size-8"
			aria-label={t("common.close")}
			onclick={onclose}
		>
			<Icon name="x" class="size-4" />
		</Button>
	</div>
	<span class="text-caption text-text-muted tabular-nums">
		{t("theme.contrast_pass", {
			pass: contrast.length - failing.length,
			total: contrast.length
		})}
	</span>
	<p class="text-caption text-text-muted">{t("theme.contrast_hint")}</p>
	<ul class="flex flex-col gap-1">
		{#each failing as pair (pair.text + pair.bg)}
			<li>
				<button
					type="button"
					class="flex min-h-9 w-full items-center gap-2 rounded-sm px-2 text-left text-caption hover:bg-layer-3 focus-visible:outline-2 focus-visible:outline-accent-color"
					onclick={() => onopen(pathOfPalette(pair.text))}
				>
					<span
						class="grid size-6 shrink-0 place-items-center rounded-xs text-caption font-medium"
						style:background={swatchCss(palette[pair.bg], pageHue)}
						style:color={swatchCss(palette[pair.text], pageHue)}>Aa</span
					>
					<span class="min-w-0 flex-1"
						>{t("theme.contrast_pair", { text: pair.text, bg: pair.bg })}</span
					>
					<span class="text-text-muted tabular-nums">
						{t("theme.contrast_needs", { lc: String(pair.lc), min: String(pair.min) })}
					</span>
				</button>
			</li>
		{/each}
	</ul>
</div>
