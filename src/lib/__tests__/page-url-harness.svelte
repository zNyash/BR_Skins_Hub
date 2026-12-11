<script lang="ts">
	import { useTabs, useUrlQuery } from "../page-url.svelte";

	let { defaultTab }: { defaultTab?: string } = $props();

	const q = useUrlQuery();
	// svelte-ignore state_referenced_locally
	if (defaultTab) useTabs((url) => url.searchParams.get("tab") ?? defaultTab);
</script>

<input bind:value={q.value} aria-label="query" />
<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
<a href={q.hrefWith("/x")}>link</a>
