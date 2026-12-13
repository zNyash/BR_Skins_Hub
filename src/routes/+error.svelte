<script lang="ts">
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import PageMeta from "$comp/page-meta.svelte";
	import { staticMeta } from "$lib/meta";
	import { Button } from "@brskins/ui/primitives/button";

	const isNotFound = $derived(page.status === 404);
	// SvelteKit's own message for unknown urls is just "Not Found"; ours (e.g. "Player not found") say more.
	const detail = $derived(page.error?.message === "Not Found" ? null : page.error?.message);
	// Back to the list the visitor came through: a missing skin goes back to the skins.
	const back = $derived(
		page.url.pathname === "/skins" || page.url.pathname.startsWith("/skins/")
			? { href: "/skins", label: t("public.error.back_skins") }
			: { href: "/", label: t("public.error.back_players") }
	);
</script>

<PageMeta
	meta={staticMeta(
		isNotFound ? "public.error.not_found_title" : "public.error.title",
		// The detail is in the visitor's language; the embed stays English, so it has none.
		"",
		page.url,
		t
	)}
/>

<header class="flex h-11 items-center justify-center bg-surface">
	<Button variant="ghost" href="/">
		<Icon name="user-round" />
		{t("public.nav.players")}
	</Button>
	<Button variant="ghost" href="/skins">
		<Icon name="brush" />
		{t("public.nav.skins")}
	</Button>
</header>

<main class="flex flex-col items-center gap-3 px-4 py-24 text-center">
	<p class="text-6xl font-bold text-accent-color">{page.status}</p>
	<h1 class="text-page-title">
		{t(isNotFound ? "public.error.not_found_heading" : "public.error.heading")}
	</h1>
	{#if detail}
		<p class="text-text-muted">{detail}</p>
	{/if}
	{#if page.error?.errorId}
		<p class="text-caption text-text-muted">
			{t("public.error.reference", { id: page.error.errorId })}
		</p>
	{/if}
	<Button href={back.href} class="mt-4">
		<Icon name="arrow-left" />
		{back.label}
	</Button>
</main>
