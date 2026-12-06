<script lang="ts">
	import ColorInput from "../color-input.svelte";

	let { css = $bindable("#000000"), oncss }: { css?: string; oncss?: (css: string) => void } =
		$props();

	$effect(() => oncss?.(css));
</script>

<ColorInput bind:css label="on-accent-color" />
