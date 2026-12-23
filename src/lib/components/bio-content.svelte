<script lang="ts">
	import "$lib/bio/bio.css";

	// HTML from renderBio: every text and attribute in it is escaped, and tags go through its allowlist.
	let { html }: { html: string } = $props();
</script>

<!-- eslint-disable-next-line svelte/no-at-html-tags -- renderBio output, escaped and allowlisted -->
{@html html}
