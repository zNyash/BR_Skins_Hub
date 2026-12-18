<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { declarationsToStyle, themeDeclarations } from "$lib/theme/emit";
	import type { Theme } from "$lib/theme/model";

	let { theme, hues = [0, 60, 120, 180, 240, 300] }: { theme: Theme; hues?: number[] } = $props();

	const style = $derived(declarationsToStyle(themeDeclarations(theme)));
</script>

<div class="flex flex-col gap-2">
	<span class="text-label text-text-muted">{t("dashboard.theme.across_hues")}</span>
	<div class="grid grid-cols-6 gap-1 @min-[480px]:gap-2">
		<!-- Each mini preview is its own scope: the same variables, its own hue. -->
		{#each hues as hue (hue)}
			<div
				class="flex flex-col gap-1 rounded-md bg-surface p-1 shadow-[inset_0_0_0_1px_var(--layer-2)] @min-[480px]:gap-2 @min-[480px]:rounded-lg @min-[480px]:p-2"
				style="{style}; --hue: {hue}"
			>
				<div
					class="flex flex-col gap-1 rounded-sm bg-layer-1 p-1 @min-[480px]:rounded-md @min-[480px]:p-2"
				>
					<span class="h-1 w-[70%] rounded-xs bg-text"></span>
					<span class="h-1 w-1/2 rounded-xs bg-text-muted"></span>
					<span class="h-2 w-3/5 rounded-xs bg-accent-color @min-[480px]:h-3 @min-[480px]:w-10"
					></span>
				</div>
				<span class="text-caption text-text-muted tabular-nums">{hue}°</span>
			</div>
		{/each}
	</div>
</div>
