<script lang="ts">
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { staticMeta } from "$lib/meta";
	import { changelogSeen } from "$lib/changelog/seen.svelte";
	import PageMeta from "$comp/page-meta.svelte";
	import { updates } from "$lib/changelog";
	import UpdateEntry from "./update-entry.svelte";

	$effect(() => {
		changelogSeen.mark(page.data.newest_update);
	});
</script>

<PageMeta meta={staticMeta("public.changelog.title", "What's new on BR Skins Hub.", page.url, t)} />

<main class="mx-auto flex w-full max-w-2xl flex-col gap-8 px-4 py-8">
	<header class="flex flex-col gap-2">
		<h1 class="text-page-title">{t("public.changelog.title")}</h1>
		<p class="text-caption text-text-muted">{t("public.changelog.subtitle")}</p>
	</header>

	<section aria-label={t("public.changelog.title")} class="flex flex-col gap-12">
		{#each updates as update (update.date)}
			<UpdateEntry {update} />
		{/each}
	</section>
</main>
