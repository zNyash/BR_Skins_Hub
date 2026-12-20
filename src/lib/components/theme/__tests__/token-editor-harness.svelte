<script lang="ts">
	import type { Token } from "$lib/theme/v1/model";
	import TokenEditor from "../token-editor.svelte";

	let { token = $bindable(), ontoken }: { token: Token; ontoken?: (token: Token) => void } =
		$props();

	$effect(() => ontoken?.($state.snapshot(token)));
</script>

<TokenEditor bind:token name="accent-color" pageHue={250} />
