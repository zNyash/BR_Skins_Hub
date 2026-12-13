<script lang="ts">
	import PageMeta from "$comp/page-meta.svelte";
	import { page } from "$app/state";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { staticMeta } from "$lib/meta";
	import PrivacyEn from "./privacy-en.svelte";
	import PrivacyPt from "./privacy-pt.svelte";
</script>

<!-- The policy itself is hand-written in each language, not dictionary lines; the embed stays English. -->
<PageMeta
	meta={{
		...staticMeta("public.privacy.title", "What BR Skins Hub stores and why.", page.url, t),
		ogTitle: "Privacy Policy"
	}}
/>

{#if locale() === "pt"}
	<PrivacyPt />
{:else}
	<PrivacyEn />
{/if}
