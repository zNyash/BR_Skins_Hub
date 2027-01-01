<script lang="ts">
	import { onMount, untrack } from "svelte";
	import { afterNavigate, onNavigate } from "$app/navigation";
	import { page, updated } from "$app/state";
	import favicon from "$lib/assets/favicon.svg";
	import { t } from "$lib/i18n/t.svelte";
	import { htmlLang } from "$lib/i18n/core";
	import { carriedLook, carriedOn, lookStyle, pickLook, type Look } from "$lib/look";
	import { themeColor } from "$lib/theme-color";
	import { transitionKind } from "$lib/transition";
	import { followMotionChoice } from "$lib/motion-choice.svelte";
	import { startMorph } from "$lib/morph";
	import { entrancePlays } from "$lib/entrance";
	import { entrance } from "$lib/entrance.svelte";
	import { lookPreview } from "$lib/look-preview.svelte";
	import { clearKeptCopies } from "$lib/kept-copy.svelte";
	import { lookCarried } from "$lib/carried-look.svelte";
	import SettingsHost from "$lib/settings/settings-host.svelte";
	import { ConfirmDialog } from "@brskins/ui/confirm-dialog";
	import { Toaster } from "@brskins/ui/primitives/sonner";
	import { toast } from "svelte-sonner";
	import "./layout.css";

	let { data, children } = $props();

	// page.data.page_look is only there on a profile.
	const pageLook: Look | undefined = $derived(page.data.page_look);
	const look = $derived(
		pickLook({
			preview: lookPreview.value,
			page: pageLook !== undefined ? pageLook : carriedOn(lookCarried.value, page.url.pathname),
			viewer: data.user?.look ?? null,
			useMine: data.user?.use_my_color ?? false,
			replaceOthers: data.user?.replace_others ?? false
		})
	);
	// lookStyle only emits re-formatted numbers and picklist var refs, so writing it into the style
	// tag below is safe. `html:root` is more specific than layout.css's defaults, so this one always wins.
	const style = $derived(lookStyle(look));

	onMount(followMotionChoice);

	// SSR sets <html lang>; after a switch without a reload this keeps it in step.
	$effect(() => {
		document.documentElement.lang = htmlLang(data.locale);
	});

	// Logged out here, in another tab, or because the session ended: staff data doesn't stay behind.
	const signedOut = $derived(data.user === null);
	$effect(() => {
		if (signedOut) void clearKeptCopies();
	});

	// A color the owner was trying out never follows them to another page.
	// Only when the page changes: a link to the page you're on (the Settings tab you're already on)
	// would otherwise drop a color being tried out, with no warning since the guard lets it through.
	afterNavigate((n) => {
		// `from.url` is null on the first load of a page with ssr off, though its type says otherwise.
		if (n.from?.url?.pathname !== n.to?.url.pathname) lookPreview.value = null;
		// The carried look has stopped showing by now (carriedOn); forget it, so Back to that skin
		// later doesn't bring it back.
		if (lookCarried.value && lookCarried.value.path !== n.to?.url.pathname) {
			lookCarried.value = undefined;
		}
	});

	// A skin opened from a profile keeps that player's colors ($lib/look carriedLook). Set before the
	// page changes, so it lands in the same frame as the new page; the old page is still a profile
	// then, and its own look wins. Leaving clears nothing here: see carriedOn.
	onNavigate((n) => {
		lookCarried.value = carriedLook({
			from: n.from?.url,
			to: n.to?.url,
			fromLook: pageLook,
			current: lookCarried.value
		});
	});

	// Pages and profile tabs change with the browser's View Transitions: it animates snapshots of the
	// old and new screen on the GPU, so nothing re-renders meanwhile. Older browsers just switch.
	// The motion (and its plain-fade version for reduced motion) lives in layout.css.
	onNavigate((navigation) => {
		const from = navigation.from?.url;
		const to = navigation.to?.url;
		// A link that opens the Settings window (e.g. its Edit on my page) skips the fade: the
		// profile header's named layer would sit above the window for the length of it.
		if (!document.startViewTransition || to?.searchParams.has("settings")) {
			entrance.play = entrancePlays(navigation.type, from, to, false);
			return;
		}
		document.documentElement.dataset.transition = transitionKind(from, to);
		// A player row and their profile header, or a skin card and its page, morph into each other, both ways ($lib/morph).
		const morph = startMorph(from, to);
		// The lists' cards come in by rows ($lib/entrance), except while a morph moves one of them.
		entrance.play = entrancePlays(navigation.type, from, to, morph !== null);
		return new Promise((resolve) => {
			let started = false;
			const transition = document.startViewTransition(async () => {
				started = true;
				resolve();
				await navigation.complete;
				morph?.markNew();
			});
			// If the fade gets skipped (hidden tab, a second click mid-fade) the page still changes;
			// ignore the error the browser reports for the skipped fade.
			transition.ready.catch(() => {});
			transition.finished.finally(() => morph?.clear());
			// The fade waits for the next frame, and a background tab draws none, so the page would
			// never change. After 100ms it changes without the fade.
			setTimeout(() => {
				if (started) return;
				transition.skipTransition();
				resolve();
			}, 100);
		});
	});

	const NOTICE_KEYS = {
		checks: "public.login_notice.checks",
		paused: "public.login_notice.paused",
		capped: "public.login_notice.paused",
		logins_paused: "public.login_notice.logins_paused",
		rate_limited: "public.login_notice.rate_limited",
		session_ended: "public.login_notice.session_ended"
	} as const;

	// The note about an unusual login or an ended session. A string, so a data reload that brings
	// the same note again doesn't count as a new one.
	const noticeKey = $derived(JSON.stringify(data.login_notice ?? null));
	$effect(() => {
		if (noticeKey !== "null") untrack(showLoginNotice);
	});

	function showLoginNotice() {
		const notice = data.login_notice;
		if (!notice) return;
		if (notice.kind === "self_deleted") {
			const date = new Date(notice.until ?? 0).toLocaleDateString(htmlLang(data.locale));
			const owner = notice.owner_osu_id;
			toast(t("public.login_notice.self_deleted", { date }), {
				duration: 20_000,
				action: owner
					? {
							label: t("public.login_notice.message_owner"),
							onClick: () => window.open(`https://osu.ppy.sh/users/${owner}`, "_blank")
						}
					: undefined
			});
			return;
		}
		toast(t(NOTICE_KEYS[notice.kind]), { duration: 12_000 });
	}

	// A new deploy went out while this tab was open. The next link click loads the new version on
	// its own (SvelteKit does a full reload once `updated` is set); this offers it right away.
	$effect(() => {
		if (!updated.current) return;
		// Untracked: t() reads the page data, and a reload would show the note again.
		untrack(() =>
			toast(t("public.update.available"), {
				duration: Infinity,
				action: { label: t("public.update.refresh"), onClick: () => location.reload() }
			})
		);
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<!-- Discord paints a link embed's stripe with this. -->
	<meta name="theme-color" content={themeColor(look)} />
	{#if style !== null}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html `<style>${style}</style>`}
	{/if}
</svelte:head>
<Toaster toastOptions={{ class: "shadow-float!" }} />
<ConfirmDialog confirmLabel={t("common.confirm")} cancelLabel={t("common.cancel")} />
{@render children()}
<SettingsHost />
