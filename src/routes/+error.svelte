<script lang="ts">
	import { page } from "$app/state";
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
			? { href: "/skins", label: "Back to skins" }
			: { href: "/", label: "Back to players" }
	);
</script>

<PageMeta meta={staticMeta(isNotFound ? "Not found" : "Error", detail ?? "", page.url)} />

<header class="flex h-11 items-center justify-center bg-surface">
	<Button variant="ghost" href="/">
		<Icon name="user-round" />
		Players
	</Button>
	<Button variant="ghost" href="/skins">
		<Icon name="brush" />
		Skins
	</Button>
</header>

<main class="flex flex-col items-center gap-3 px-4 py-24 text-center">
	<p class="text-6xl font-bold text-accent-color">{page.status}</p>
	<h1 class="text-page-title">
		{isNotFound ? "This page doesn't exist" : "Something went wrong"}
	</h1>
	{#if detail}
		<p class="text-text-muted">{detail}</p>
	{/if}
	{#if page.error?.errorId}
		<p class="text-caption text-text-muted">Reference: {page.error.errorId}</p>
	{/if}
	<Button href={back.href} class="mt-4">
		<Icon name="arrow-left" />
		{back.label}
	</Button>
</main>
