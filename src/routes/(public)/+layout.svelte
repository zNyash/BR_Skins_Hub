<script lang="ts">
	import { ScrollState } from "runed";
	import { t } from "$lib/i18n/t.svelte";
	import { playerPath } from "$lib/paths";
	import Navbar from "./components/navbar.svelte";
	import { CREATOR } from "./constants";

	let { children } = $props();

	const scroll = new ScrollState({ element: () => window });

	const isFloating = $derived(scroll.y > 60);
</script>

<div class="h-11"></div>

<header class="fixed top-0 right-[var(--theme-editor-inset,0px)] left-0 z-50 flex justify-center">
	<Navbar {isFloating} />
</header>

<div class="flex min-h-[calc(100dvh-2.75rem)] flex-col pb-24">
	{@render children()}
</div>

<footer class="border-t border-layer-2 py-6 text-center text-label text-text-muted">
	{t("public.footer.made_by")}
	<a href={playerPath(CREATOR.osu_id)} class="text-body-strong text-text hover:text-accent-color">
		{CREATOR.name}
	</a>
</footer>
