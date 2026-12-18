<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { CHROMA_RANGE, type Chroma } from "$lib/theme/model";
	import NumberInput from "./number-input.svelte";
	import Segmented from "./segmented.svelte";

	let {
		value = $bindable(),
		l = 50,
		label: labelProp
	}: { value: Chroma; l?: number; label?: string } = $props();

	// The default reads here, not in $props(), so it follows a language switch.
	const label = $derived(labelProp ?? t("dashboard.theme.chroma"));

	const OPTIONS = $derived([
		{
			value: "follow" as const,
			label: t("dashboard.theme.follows_l"),
			short: t("dashboard.theme.follows_l_short")
		},
		{ value: "fixed" as const, label: t("dashboard.theme.fixed") }
	]);

	// Each switch keeps the current C at this lightness, so the color doesn't jump.
	function change(kind: Chroma["kind"]) {
		if (kind === "fixed" && value.kind === "follow")
			value = { kind, c: Math.min(CHROMA_RANGE[1], Number((l * value.factor).toFixed(3))) };
		else if (kind === "follow" && value.kind === "fixed")
			value = { kind, factor: l > 0 ? Number((value.c / l).toFixed(5)) : 0.001 };
	}
</script>

<div class="flex flex-col gap-2">
	<Segmented {label} options={OPTIONS} value={value.kind} onchange={change} />
	<label class="flex items-center gap-2 text-caption text-text-muted">
		{#if value.kind === "follow"}
			C = L ×
			<NumberInput
				bind:value={value.factor}
				label={t("dashboard.theme.factor", { label })}
				min={0}
				max={0.01}
				step={0.0001}
				class="w-24"
			/>
		{:else}
			C
			<NumberInput
				bind:value={value.c}
				label={t("dashboard.theme.c_value", { label })}
				min={0}
				max={CHROMA_RANGE[1]}
				step={0.001}
				class="w-20"
			/>
		{/if}
	</label>
</div>
