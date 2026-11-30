<script lang="ts">
	import { useUrlQuery } from "../url-query.svelte";

	const q = useUrlQuery();
</script>

<input bind:value={q.value} aria-label="query" />
<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
<a href={q.hrefWith("/x")}>link</a>
