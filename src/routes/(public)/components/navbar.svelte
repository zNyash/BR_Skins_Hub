<script lang="ts">
	import { visibleSections } from "../../(admin)/dashboard/sections";
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import InboxBell from "$comp/inbox-bell.svelte";
	import LanguageSwitch from "$comp/language-switch.svelte";
	import UserIcon from "./user-icon.svelte";

	let { isFloating }: { isFloating: boolean } = $props();

	const user = $derived(page.data.user);

	// Each hover adds one full turn, so the mark always spins forward and stays put on hover-out
	// (a hover-only rotate would turn back the other way when the pointer leaves).
	let turns = $state(0);
	function spin() {
		if (!matchMedia("(prefers-reduced-motion: reduce)").matches) turns++;
	}
</script>

<nav
	class="flex h-11 w-full items-center justify-center transition-[max-width,background-color,box-shadow,border-radius] duration-slow ease-out [view-transition-name:navbar] motion-reduce:transition-none {isFloating
		? 'max-w-5xl rounded-b-md bg-surface/75 shadow-[0_1px_8px_var(--crust)] backdrop-blur-md'
		: 'max-w-[100vw] bg-surface'}"
>
	<!-- Three columns keep the links centred whatever the sides hold. -->
	<div
		class="flex w-full max-w-5xl items-center justify-between px-2 max-sm:px-4 sm:grid sm:grid-cols-[1fr_auto_1fr]"
	>
		<!-- Wordmark: the Modular Skin osu! cursor (cursor.svg) moving in a circle, its cursortrail.svg
		     copies fading out behind it clockwise (same artwork as favicon.svg), then the name. On phones only the mark stays.
		     It rests in greyscale; each hover spins it one more turn forward while its colour fades in. -->
		<a
			href={resolve("/")}
			aria-label={t("public.nav.home_label")}
			onpointerenter={spin}
			class="group flex items-center gap-2 justify-self-start rounded-sm text-text outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-color"
		>
			<svg
				viewBox="0 0 100 100"
				fill="none"
				aria-hidden="true"
				class="size-6 overflow-visible grayscale transition-[rotate,filter] duration-700 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0"
				style:rotate="{turns * 360}deg"
			>
				<defs>
					<filter
						id="wm-trail-blur"
						x="-16"
						y="-16"
						width="64"
						height="64"
						filterUnits="userSpaceOnUse"
						color-interpolation-filters="sRGB"
					>
						<feGaussianBlur stdDeviation="4" />
					</filter>
					<!-- cursortrail.svg: four stacked blurred circles. -->
					<g id="wm-trail-sprite" fill="#FFFF00">
						<circle cx="16" cy="16" r="8" filter="url(#wm-trail-blur)" />
						<circle cx="16" cy="16" r="8" filter="url(#wm-trail-blur)" />
						<circle cx="16" cy="16" r="8" filter="url(#wm-trail-blur)" />
						<circle cx="16" cy="16" r="8" filter="url(#wm-trail-blur)" />
					</g>
					<filter
						id="wm-cursor-inner"
						x="4.59808"
						y="5"
						width="24.2487"
						height="28"
						filterUnits="userSpaceOnUse"
						color-interpolation-filters="sRGB"
					>
						<feFlood flood-opacity="0" result="bg" />
						<feBlend in="SourceGraphic" in2="bg" result="shape" />
						<feColorMatrix
							in="SourceAlpha"
							type="matrix"
							values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 127 0"
							result="hardAlpha"
						/>
						<feGaussianBlur stdDeviation="2" />
						<feComposite in2="hardAlpha" operator="arithmetic" k2="-1" k3="1" />
						<feColorMatrix type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.25 0" />
						<feBlend in2="shape" />
					</filter>
					<filter
						id="wm-cursor-blur1"
						x="0"
						y="0"
						width="33.4449"
						height="38"
						filterUnits="userSpaceOnUse"
						color-interpolation-filters="sRGB"
					>
						<feGaussianBlur stdDeviation="1" />
					</filter>
					<filter
						id="wm-cursor-blur2"
						x="7.72243"
						y="10"
						width="18"
						height="18"
						filterUnits="userSpaceOnUse"
						color-interpolation-filters="sRGB"
					>
						<feGaussianBlur stdDeviation="2" />
					</filter>
					<path id="wm-hex" d="M16.7224 2L31.4449 10.5V27.5L16.7224 36L2 27.5V10.5L16.7224 2Z" />
					<path id="wm-hex-in" d="M16.7224 3L30.5788 11V27L16.7224 35L2.86602 27V11L16.7224 3Z" />
					<mask id="wm-hex-mask"><use href="#wm-hex" fill="white" /></mask>
					<mask id="wm-hex-in-mask"><use href="#wm-hex-in" fill="white" /></mask>
				</defs>

				<g transform="translate(50 50) scale(1.07) translate(-42.9 -55.2)">
					<!-- Trail, oldest first, drawn like osu! stable without cursormiddle: same-size copies at the
						     cursor's scale (0.67x in-game size), fading by age, under the cursor. -->
					<use
						href="#wm-trail-sprite"
						transform="translate(13.9 65.9) scale(1.005)"
						opacity="0.20"
					/>
					<use
						href="#wm-trail-sprite"
						transform="translate(6.2 55.2) scale(1.005)"
						opacity="0.32"
					/>
					<use
						href="#wm-trail-sprite"
						transform="translate(2.3 42.7) scale(1.005)"
						opacity="0.43"
					/>
					<use
						href="#wm-trail-sprite"
						transform="translate(4.4 29.7) scale(1.005)"
						opacity="0.55"
					/>
					<use
						href="#wm-trail-sprite"
						transform="translate(13.0 19.8) scale(1.005)"
						opacity="0.67"
					/>
					<use
						href="#wm-trail-sprite"
						transform="translate(25.4 14.0) scale(1.005)"
						opacity="0.78"
					/>
					<use
						href="#wm-trail-sprite"
						transform="translate(38.5 15.9) scale(1.005)"
						opacity="0.90"
					/>

					<!-- cursor.svg at the same scale, centred at (66, 36). -->
					<g transform="translate(49.19 16.90) scale(1.005)">
						<use href="#wm-hex" fill="#FFFF00" opacity="0.7" />
						<rect x="16.2224" y="4" width="1" height="30" fill="#FFFF00" />
						<rect x="2.72243" y="18.5" width="28" height="1" fill="#FFFF00" />
						<path
							filter="url(#wm-cursor-inner)"
							d="M16.7224 5L28.8468 12V26L16.7224 33L4.59808 26V12L16.7224 5Z"
							fill="#FFFF00"
							fill-opacity="0.01"
						/>
						<use href="#wm-hex" stroke="#FFFF00" stroke-width="5" mask="url(#wm-hex-mask)" />
						<g filter="url(#wm-cursor-blur1)"
							><use href="#wm-hex" stroke="#FFFF00" stroke-width="6" mask="url(#wm-hex-mask)" /></g
						>
						<g filter="url(#wm-cursor-blur1)"
							><use
								href="#wm-hex-in"
								stroke="#FFFF00"
								stroke-width="4"
								mask="url(#wm-hex-in-mask)"
							/></g
						>
						<circle cx="16.7224" cy="19" r="5" fill="#FFFF00" filter="url(#wm-cursor-blur2)" />
					</g>
				</g>
			</svg>
			<span
				aria-hidden="true"
				class="text-body-strong leading-none tracking-[-0.01em] whitespace-nowrap max-sm:hidden"
			>
				<span class="font-[750]">BR</span> Skins Hub
			</span>
		</a>
		<!-- Icons only on phones, so the language and the avatar keep their room. -->
		<div class="flex">
			<Button variant="ghost" href="/">
				<Icon name="user-round" />
				<span class="max-sm:sr-only">{t("public.nav.players")}</span>
			</Button>
			<Button variant="ghost" href="/skins">
				<Icon name="brush" />
				<span class="max-sm:sr-only">{t("public.nav.skins")}</span>
			</Button>
			{#if user && visibleSections(user.role, user.translator).length > 0}
				<Button variant="ghost" href="/dashboard">
					<Icon name="layout-dashboard" />
					<span class="max-sm:sr-only">{t("public.nav.dashboard")}</span>
				</Button>
			{/if}
		</div>
		<div class="flex items-center gap-2 justify-self-end">
			<LanguageSwitch />
			<InboxBell
				class="flex size-9 items-center justify-center rounded-md text-text-muted transition-colors duration-fast hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color aria-expanded:bg-layer-2 aria-expanded:text-text"
			/>
			<UserIcon />
		</div>
	</div>
</nav>
