<script lang="ts">
	import { afterNavigate, onNavigate } from "$app/navigation";
	import { page } from "$app/state";
	import favicon from "$lib/assets/favicon.svg";
	import { pickHue } from "$lib/hue";
	import { huePreview } from "$lib/hue-preview.svelte";
	import ConfirmDialog from "$comp/confirm-dialog.svelte";
	import { Toaster } from "$comp/ui/sonner";
	import "./layout.css";

	let { data, children } = $props();

	// pickHue only ever returns a number, so writing it into the style tag below is safe.
	// `html:root` is more specific than layout.css's default `--hue`, so this one always wins.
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
			// If the fade gets skipped (hidden tab, a second click mid-fade) the page still changes;
			// ignore the error the browser reports for the skipped fade.
			transition.ready.catch(() => {});
			// The fade waits for the next frame, and a background tab draws none, so the page would
			// never change. After 100ms it changes without the fade.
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
