<script lang="ts">
	import { CurveEditor } from ".";

	let {
		value = $bindable<[number, number, number, number]>([0.4, 0.25, 0.8, 0.95]),
		samples,
		yRange,
		onvalue
	}: {
		value?: [number, number, number, number];
		samples?: number[];
		yRange?: [number, number];
		onvalue?: (v: [number, number, number, number]) => void;
	} = $props();

	$effect(() => onvalue?.([...value]));
</script>

<CurveEditor bind:value label="Test curve" {samples} {yRange} />
