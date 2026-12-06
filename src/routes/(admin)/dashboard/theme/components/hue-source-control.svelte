<script lang="ts">
	import { hueValue } from "../resolve";
	import type { HueSource } from "../model";
	import NumberInput from "./number-input.svelte";
	import Segmented from "./segmented.svelte";

	let {
		value = $bindable(),
		pageHue = 0,
		label = "Hue"
	}: { value: HueSource; pageHue?: number; label?: string } = $props();

	const OPTIONS = [
		{ value: "page", label: "Page hue", short: "Page" },
		{ value: "offset", label: "Page hue + offset", short: "+ offset" },
		{ value: "fixed", label: "Fixed" }
	] as const;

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
			Offset
			<NumberInput bind:value={value.deg} label="{label} offset in degrees" min={-180} max={180} />
			°
		</label>
	{:else if value.kind === "fixed"}
		<label class="flex items-center gap-2 text-caption text-text-muted">
			Hue
			<NumberInput bind:value={value.deg} label="{label} in degrees" min={0} max={360} wrap />
			°
		</label>
	{/if}
</div>
