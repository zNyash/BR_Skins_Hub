<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Input } from "@brskins/ui/primitives/input";
	import { fmtH, formatOklch, inSrgbGamut, oklchToHex, parseColor } from "$lib/theme/color";

	let { css = $bindable(), label }: { css: string; label: string } = $props();

	// What the field shows while it differs from the committed css (e.g. half-typed or invalid).
	let draft = $state<string | null>(null);
	const text = $derived(draft ?? css);
	const parsed = $derived(parseColor(text));
	const errorId = $props.id();

	function oninput(event: Event & { currentTarget: HTMLInputElement }) {
		draft = event.currentTarget.value;
		// Only a color that parses is committed, so a bad entry never reaches the theme.
		if (parseColor(draft)) css = draft.trim();
	}

	function onpick(event: Event & { currentTarget: HTMLInputElement }) {
		css = event.currentTarget.value;
		draft = null;
	}
</script>

<div class="flex flex-col gap-2">
	<div class="flex gap-2">
		<label
			class="relative size-11 shrink-0 cursor-pointer overflow-hidden rounded-md shadow-[inset_0_0_0_1px_var(--layer-4)] min-[900px]:size-8"
			style:background={parseColor(css) ? css : "transparent"}
		>
			<span class="sr-only">{t("dashboard.theme.pick", { label })}</span>
			<input
				type="color"
				class="absolute inset-0 size-full cursor-pointer opacity-0"
				value={parsed ? oklchToHex(parsed) : "#000000"}
				oninput={onpick}
			/>
		</label>
		<Input
			aria-label={t("dashboard.theme.color_value", { label })}
			aria-invalid={parsed ? undefined : true}
			aria-describedby={parsed ? undefined : errorId}
			spellcheck="false"
			autocomplete="off"
			class="h-11 flex-1 bg-layer-2 px-2 font-mono text-caption min-[900px]:h-8"
			value={text}
			{oninput}
			onblur={() => parseColor(text) && (draft = null)}
		/>
	</div>
	{#if parsed}
		<span class="text-caption text-text-muted tabular-nums">
			= {formatOklch(parsed.l, parsed.c, fmtH(parsed.h), parsed.alpha)}
		</span>
		{#if !inSrgbGamut(parsed)}
			<span class="flex items-center gap-2 text-caption text-warning">
				<Icon name="triangle-alert" class="size-4" />
				{t("dashboard.theme.out_of_gamut")}
			</span>
		{/if}
	{:else}
		<span id={errorId} role="alert" class="flex items-center gap-2 text-caption text-error">
			<Icon name="circle-x" class="size-4" />
			{t("dashboard.theme.not_a_color")}
		</span>
	{/if}
</div>
