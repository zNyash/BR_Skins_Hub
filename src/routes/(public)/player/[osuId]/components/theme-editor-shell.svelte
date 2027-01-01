<script lang="ts">
	import { expoOut } from "svelte/easing";
	import { prefersReducedMotion } from "@brskins/ui/motion";
	import { MediaQuery } from "svelte/reactivity";
	import { fly } from "svelte/transition";
	import { afterNavigate, beforeNavigate, goto } from "$app/navigation";
	import { t } from "$lib/i18n/t.svelte";
	import { lookPreview } from "$lib/look-preview.svelte";
	import { askConfirm } from "@brskins/ui/confirm-dialog";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { closeThemeEditor, isDirty, themeEditor } from "$lib/theme/theme-editor.svelte";
	import ThemeEditor from "./theme-editor.svelte";

	const PANEL_WIDTH = 360;
	// Extra side margin for the narrowed page, on top of its own padding.
	const PAGE_GUTTER = 24;
	const wide = new MediaQuery("min-width: 900px");

	// The page behind is the preview. The editor owns lookPreview while it's open.
	$effect(() => {
		const draft = themeEditor.draft;
		const chroma = themeEditor.chroma;
		if (!themeEditor.open || !draft) return;
		lookPreview.value = { hue: draft.hue, chroma, theme: $state.snapshot(draft.theme) };
	});

	// Wide screens make room for the panel, so nothing on the page sits under it (the public
	// layout's fixed header reads the same variable).
	$effect(() => {
		if (!themeEditor.open || !wide.current) return;
		const root = document.documentElement;
		root.style.setProperty("--theme-editor-inset", `${PANEL_WIDTH}px`);
		root.style.setProperty("--theme-editor-gutter", `${PAGE_GUTTER}px`);
		return () => {
			root.style.removeProperty("--theme-editor-inset");
			root.style.removeProperty("--theme-editor-gutter");
		};
	});

	// Leaving the page closes the editor; it's module state, so it would otherwise follow the
	// visitor to the next profile.
	$effect(() => () => closeThemeEditor());
	// Set once the visitor agreed to discard, so the navigation that follows isn't asked again.
	let confirmedLeave = false;
	afterNavigate((n) => {
		confirmedLeave = false;
		if (n.from && n.from.url.pathname !== n.to?.url.pathname) closeThemeEditor();
	});

	// Tabs keep the pathname, so only leaving the profile asks about unsaved edits.
	beforeNavigate((n) => {
		if (confirmedLeave || !isDirty()) return;
		if (n.type === "leave") return n.cancel(); // the browser shows its own warning
		if (!n.to || n.to.url.pathname === n.from?.url.pathname) return;
		n.cancel();
		// Read now: the navigation object is done with once the dialog resolves.
		const to = n.to.url;
		const delta = n.type === "popstate" ? n.delta : null;
		askConfirm({
			title: t("profile.theme_editor.discard_title"),
			description: t("profile.theme_editor.discard_text"),
			confirmLabel: t("profile.theme_editor.discard"),
			cancelLabel: t("common.cancel"),
			destructive: true
		}).then(async (confirmed) => {
			if (!confirmed) return;
			confirmedLeave = true;
			closeThemeEditor();
			// The cancelled Back/Forward was undone, so replaying it keeps the history as it was;
			// goto would push a new entry. goto also refuses other sites.
			if (to.origin !== location.origin) location.href = to.href;
			else if (delta !== null) history.go(delta);
			// `to` is a URL SvelteKit already resolved for this navigation.
			// eslint-disable-next-line svelte/no-navigation-without-resolve
			else await goto(to);
		});
	});

	// --- Phone drawer: the handle drags the drawer 1:1; down far or fast enough shrinks it to the pill.
	let drawer = $state<HTMLElement>();
	let dragY = $state<number | null>(null);
	let startPointer = 0;
	let startY = 0;
	let moved = false;
	let samples: { y: number; t: number }[] = [];

	// A drag can start mid-animation, so it picks the drawer up from where it is now.
	function currentY(): number {
		if (!drawer) return 0;
		return new DOMMatrix(getComputedStyle(drawer).transform).m42;
	}

	function onPointerDown(event: PointerEvent) {
		if (event.button !== 0) return;
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		startPointer = event.clientY;
		startY = currentY();
		moved = false;
		samples = [{ y: event.clientY, t: event.timeStamp }];
		dragY = startY;
	}

	function onPointerMove(event: PointerEvent) {
		if (dragY === null) return;
		const delta = event.clientY - startPointer;
		if (Math.abs(delta) > 4) moved = true;
		const y = startY + delta;
		// Past the open position it resists instead of stopping dead.
		dragY = y < 0 ? y * 0.2 : y;
		samples = [...samples, { y: event.clientY, t: event.timeStamp }].filter(
			(s) => event.timeStamp - s.t < 100
		);
	}

	function onPointerUp(event: PointerEvent) {
		if (dragY === null) return;
		const height = drawer?.offsetHeight ?? 1;
		const first = samples[0];
		const velocity =
			first && event.timeStamp > first.t
				? (event.clientY - first.y) / (event.timeStamp - first.t)
				: 0;
		// A tap on the handle shrinks it too.
		themeEditor.minimized = !moved || velocity > 0.5 || dragY > height / 3;
		dragY = null;
	}

	function onPointerCancel() {
		dragY = null;
	}

	// The editor slides in from its edge and leaves the same way, so the hand-off from the settings
	// window reads as one move. The site's speed tokens (200ms in, 150ms out) and curve (expoOut is
	// cubic-bezier(0.16, 1, 0.3, 1)). Reduced motion: a fade, no slide. `global`, because the
	// outer `{#if}` is what opens and closes it.
	const edge = (axis: "x" | "y", duration: number) => {
		const reduce = prefersReducedMotion();
		return {
			[axis]: reduce ? 0 : "100%",
			opacity: reduce ? 0 : 1,
			duration,
			easing: expoOut
		};
	};

	function drawerOffset(): string {
		if (dragY !== null) return `translateY(${dragY}px)`;
		if (themeEditor.minimized) return "translateY(100%)";
		return "translateY(0)";
	}
	const drawerTransform = $derived(drawerOffset());
</script>

{#if themeEditor.open && themeEditor.draft}
	{#if wide.current}
		<aside
			aria-label={t("profile.theme_editor.title")}
			class="fixed top-0 right-0 bottom-0 z-40 flex flex-col border-l border-layer-2 bg-layer-1 shadow-float"
			style:width="{PANEL_WIDTH}px"
			in:fly|global={edge("x", 200)}
			out:fly|global={edge("x", 150)}
		>
			<ThemeEditor />
		</aside>
	{:else}
		<section
			bind:this={drawer}
			aria-label={t("profile.theme_editor.title")}
			inert={themeEditor.minimized && dragY === null}
			class={cn(
				"fixed inset-x-0 bottom-0 z-40 flex h-[70dvh] flex-col rounded-t-xl bg-layer-1 pb-[env(safe-area-inset-bottom)] shadow-float",
				dragY === null &&
					"transition-transform duration-slow ease-(--ease-drawer) motion-reduce:transition-none"
			)}
			style:transform={drawerTransform}
			in:fly|global={edge("y", 200)}
			out:fly|global={edge("y", 150)}
		>
			<button
				type="button"
				aria-label={t("profile.theme_editor.minimize")}
				class="flex h-6 w-full shrink-0 cursor-grab touch-none items-center justify-center active:cursor-grabbing"
				onpointerdown={onPointerDown}
				onpointermove={onPointerMove}
				onpointerup={onPointerUp}
				onpointercancel={onPointerCancel}
				onclick={(e) => {
					// Pointer taps are handled on pointerup; this is the keyboard's way in.
					if (e.detail === 0) themeEditor.minimized = true;
				}}
			>
				<span class="h-1 w-12 rounded-full bg-layer-4"></span>
			</button>
			<ThemeEditor />
		</section>
		{#if themeEditor.minimized}
			<button
				type="button"
				class="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] left-1/2 z-40 flex -translate-x-1/2 press items-center gap-2 rounded-full bg-layer-3 px-4 py-2 text-body-strong shadow-float"
				onclick={() => (themeEditor.minimized = false)}
			>
				<Icon name="palette" class="size-4" />
				{t("profile.theme_editor.restore")}
			</button>
		{/if}
	{/if}
{/if}
