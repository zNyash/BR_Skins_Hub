<script lang="ts">
	import type { Color } from "$lib/theme/model";
	import ColorPicker from "../color-picker.svelte";

	let {
		start,
		pageHue = 250,
		matched,
		onchange
	}: {
		start: Color;
		pageHue?: number;
		matched?: boolean;
		onchange: (color: Color, phase: "move" | "end") => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let value = $state(start);
</script>

<ColorPicker
	name="accent-color"
	{value}
	before={start}
	{pageHue}
	scaled={false}
	swatches={[{ name: "layer-3", color: { l: 32, c: 0.035, h: 0, follow: true } }]}
	matchAccent={matched === undefined ? undefined : { on: matched, onchange: () => {} }}
	onchange={(next, phase) => {
		value = next;
		onchange(next, phase);
	}}
	onclose={() => {}}
/>
