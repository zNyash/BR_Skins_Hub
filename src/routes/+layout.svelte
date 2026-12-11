<script lang="ts">
	import { afterNavigate, onNavigate } from "$app/navigation";
	import { page } from "$app/state";
	import favicon from "$lib/assets/favicon.svg";
	import { pickHue } from "$lib/hue";
	import { morphPlayer, transitionKind } from "$lib/transition";
	import { nameMorphParts } from "$lib/morph";
	import { huePreview } from "$lib/hue-preview.svelte";
	import { ConfirmDialog } from "@brskins/ui/confirm-dialog";
	import { Toaster } from "@brskins/ui/primitives/sonner";
	import "./layout.css";

	let { data, children } = $props();

	// pickHue only ever returns a number, so writing it into the style tag below is safe.
	// `html:root` is more specific than layout.css's default `--hue`, so this one always wins.
	const hue = $derived(
		pickHue(page.data.page_hue, data.user?.hue, data.user?.use_my_color ?? false, huePreview.value)
	);

	// A color the owner was trying out never follows them to another page.
	afterNavigate(() => (huePreview.value = null));

	// Pages and profile tabs change with the browser's View Transitions: it animates snapshots of the
	// old and new screen on the GPU, so nothing re-renders meanwhile. Older browsers just switch.
	// The motion (and its plain-fade version for reduced motion) lives in layout.css.
	onNavigate((navigation) => {
		if (!document.startViewTransition) return;
		const from = navigation.from?.url;
		const to = navigation.to?.url;
		// A player row and their profile header morph into each other, both ways ($lib/morph).
		// Reduced motion keeps the plain crossfade.
		const osuId = matchMedia("(prefers-reduced-motion: reduce)").matches
			? null
			: morphPlayer(from, to);
		// The old page's parts are named before its snapshot, the new page's once it has rendered.
		let clearOld = osuId === null ? null : nameMorphParts(document, osuId);
		let clearNew: (() => void) | null = null;
		document.documentElement.dataset.transition = clearOld ? "morph" : transitionKind(from, to);
		return new Promise((resolve) => {
			let started = false;
			const transition = document.startViewTransition(async () => {
				started = true;
				resolve();
				await navigation.complete;
				if (clearOld) {
					clearOld();
					clearOld = null;
					clearNew = nameMorphParts(document, osuId!);
					// The row isn't on screen (scrolled away, filtered out): the plain page fade.
					if (!clearNew) document.documentElement.dataset.transition = transitionKind(from, to);
				}
			});
			// If the fade gets skipped (hidden tab, a second click mid-fade) the page still changes;
			// ignore the error the browser reports for the skipped fade.
			transition.ready.catch(() => {});
			// Names left behind would morph unrelated elements on the next navigation.
			transition.finished.finally(() => {
				clearOld?.();
				clearNew?.();
			});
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
