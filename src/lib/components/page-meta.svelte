<script lang="ts">
	import { TITLE_SUFFIX, type PageMeta } from "$lib/meta";

	let { meta }: { meta: PageMeta } = $props();
</script>

<svelte:head>
	<title>{meta.title}</title>
	<meta name="description" content={meta.description} />

	<meta property="og:site_name" content={TITLE_SUFFIX} />
	<meta property="og:type" content="website" />
	<meta property="og:title" content={meta.ogTitle} />
	<meta property="og:description" content={meta.description} />
	<meta property="og:url" content={meta.url} />
	<meta property="og:image" content={meta.image} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />

	<meta name="twitter:card" content={meta.card} />
	<meta name="twitter:title" content={meta.ogTitle} />
	<meta name="twitter:description" content={meta.description} />
	<meta name="twitter:image" content={meta.image} />
</svelte:head>
