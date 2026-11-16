<script lang="ts">
	import { afterNavigate, onNavigate } from "$app/navigation";
	import { page } from "$app/state";
	import ConfirmDialog from "$comp/confirm-dialog.svelte";
	import { Toaster } from "$comp/ui/sonner";
	import favicon from "$lib/assets/favicon.svg";
	import { pickHue } from "$lib/hue";
	import { huePreview } from "$lib/hue-preview.svelte";
	import "./layout.css";

	let { data, children } = $props();

	// While the owner tries a color in Settings, that preview wins. Otherwise a player's page uses
	// their color, and every other page uses the logged-in player's,
	// unless they turned "My color everywhere" off (see pickHue).
	// pickHue only ever returns a plain number, so it's safe to write into the style below.
	// `html:root` outranks layout.css's `:root, .dark { --hue: 0 }` (<html> has class="dark"),
	// whichever stylesheet the browser loads last.
	const hue = $derived(
		pickHue(page.data.page_hue, data.user?.hue, data.user?.use_my_color ?? false, huePreview.value)
	);

	// A color the owner was trying out never follows them to another page.
	afterNavigate(() => (huePreview.value = null));

	// Pages and profile tabs dissolve into each other with the browser's View Transitions: it fades
	// snapshots of the old and new screen on the GPU, so nothing re-renders during the fade.
	// Older browsers and reduced motion just switch. The timing lives in layout.css.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		return new Promise((resolve) => {
			let started = false;
			const transition = document.startViewTransition(async () => {
				started = true;
				resolve();
				await navigation.complete;
			});
			// A skipped transition (hidden tab, a second click mid-fade) still navigates; only its
			// `ready` promise rejects, so don't let that surface as an uncaught error.
			transition.ready.catch(() => {});
			// The transition starts on the next frame. A tab that draws no frames (in the background)
			// would hold the navigation forever, so after 100ms it goes ahead without the fade.
			setTimeout(() => {
				if (started) return;
				transition.skipTransition();
				resolve();
			}, 100);
		});
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	{#if hue !== null}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<style>html:root{--hue:${hue}}</style>`}
	{/if}
</svelte:head>
<Toaster toastOptions={{ class: "shadow-float!" }} />
<ConfirmDialog />
{@render children()}
