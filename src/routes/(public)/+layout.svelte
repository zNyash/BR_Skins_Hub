<script lang="ts">
	import { onMount } from "svelte";
	import { ScrollState } from "runed";
	import { t } from "$lib/i18n/t.svelte";
	import { followChangelogSeen } from "$lib/changelog/seen.svelte";
	import { playerPath } from "$lib/paths";
	import ChangelogLink from "./components/changelog-link.svelte";
	import MotionMenu from "./components/motion-menu.svelte";
	import Navbar from "./components/navbar.svelte";
	import { CREATOR } from "./constants";

	let { children } = $props();

	onMount(followChangelogSeen);
	const scroll = new ScrollState({ element: () => window });

	const isFloating = $derived(scroll.y > 60);
</script>

<div class="h-11"></div>

<!-- Same insets as the body (layout.css), so the navbar lines up with the page beside the theme
     editor. -->
<header
	class="fixed top-0 right-[calc(var(--theme-editor-inset,0px)+var(--theme-editor-gutter,0px))] left-(--theme-editor-gutter,0px) z-50 flex justify-center"
>
	<Navbar {isFloating} />
</header>

<div class="flex min-h-[calc(100dvh-2.75rem)] flex-col pb-24">
	{@render children()}
</div>

<footer
	class="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 border-t border-layer-2 py-4 text-label text-text-muted"
>
	<p>
		{t("public.footer.made_by")}
		<a href={playerPath(CREATOR.osu_id)} class="text-body-strong text-text hover:text-accent-color">
			{CREATOR.name}
		</a>
	</p>
	<ChangelogLink />
	<MotionMenu />
</footer>
