<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { changelogSeen } from "$lib/changelog/seen.svelte";
	import { t } from "$lib/i18n/t.svelte";

	const hasNew = $derived(changelogSeen.hasNew(page.data.newest_update));
</script>

<a
	href={resolve("/(public)/changelog")}
	class="flex h-9 items-center gap-1 rounded-md px-2 text-label text-text-muted hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color pointer-coarse:h-11"
>
	<span class="relative">
		{t("public.changelog.title")}
		{#if hasNew}
			<span
				aria-hidden="true"
				class="absolute -top-0.5 -right-2 size-2 rounded-full bg-accent-color"
			></span>
			<span class="sr-only">{t("public.changelog.new")}</span>
		{/if}
	</span>
</a>
