<script lang="ts">
	import type { LinkType } from "$lib/links";
	import LinksEditor from "../links-editor.svelte";

	let { initial }: { initial: { type: LinkType; value: string }[] } = $props();
	// svelte-ignore state_referenced_locally
	let links = $state(initial);
</script>

<LinksEditor bind:links />
<output data-testid="links">{JSON.stringify(links)}</output>
