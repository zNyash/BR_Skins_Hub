<script lang="ts">
	// Test-only: an input bound to useUrlQuery, and a link built with hrefWith.
	import { useUrlQuery } from "../url-query.svelte";

	const q = useUrlQuery();
</script>

<input bind:value={q.value} aria-label="query" />
<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
<a href={q.hrefWith("/x")}>link</a>
