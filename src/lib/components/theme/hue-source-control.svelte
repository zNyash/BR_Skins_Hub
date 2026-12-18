<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { hueValue } from "$lib/theme/resolve";
	import type { HueSource } from "$lib/theme/model";
	import NumberInput from "./number-input.svelte";
	import Segmented from "./segmented.svelte";

	let {
		value = $bindable(),
		pageHue = 0,
		label: labelProp
	}: { value: HueSource; pageHue?: number; label?: string } = $props();

	// The default reads here, not in $props(), so it follows a language switch.
	const label = $derived(labelProp ?? t("common.hue"));

	const OPTIONS = $derived([
		{
			value: "page" as const,
			label: t("dashboard.theme.page_hue"),
			short: t("dashboard.theme.page_hue_short")
		},
		{
			value: "offset" as const,
			label: t("dashboard.theme.page_offset"),
			short: t("dashboard.theme.page_offset_short")
		},
		{ value: "fixed" as const, label: t("dashboard.theme.fixed") }
	]);

	// A fixed hue starts where the token is now, so switching doesn't change its look.
	function change(kind: HueSource["kind"]) {
		if (kind === "page") value = { kind };
		else if (kind === "offset") value = { kind, deg: 30 };
		else value = { kind, deg: Math.round(hueValue(value, pageHue)) };
	}
</script>

<div class="flex flex-col gap-2">
	<Segmented {label} options={OPTIONS} value={value.kind} onchange={change} />
	{#if value.kind === "offset"}
		<label class="flex items-center gap-2 text-caption text-text-muted">
			{t("dashboard.theme.offset")}
			<NumberInput
				bind:value={value.deg}
				label={t("dashboard.theme.offset_degrees", { label })}
				min={-180}
				max={180}
			/>
			°
		</label>
	{:else if value.kind === "fixed"}
		<label class="flex items-center gap-2 text-caption text-text-muted">
			{t("common.hue")}
			<NumberInput
				bind:value={value.deg}
				label={t("dashboard.theme.in_degrees", { label })}
				min={0}
				max={360}
				wrap
			/>
			°
		</label>
	{/if}
</div>
