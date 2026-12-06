<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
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
	class="flex h-11 w-full items-center justify-center transition-[max-width,background-color,box-shadow,border-radius] duration-200 ease-out [view-transition-name:navbar] motion-reduce:transition-none {isFloating
		? 'max-w-5xl rounded-b-md bg-surface/75 shadow-[0_1px_8px_var(--crust)] backdrop-blur-md'
		: 'max-w-[100vw] bg-surface'}"
>
	<!-- Three columns keep the links centred whatever the sides hold. -->
	<div
		class="flex w-full max-w-5xl items-center justify-between px-2 max-sm:px-4 sm:grid sm:grid-cols-[1fr_auto_1fr]"
	>
		<!-- Wordmark: an osu! cursor (the yellow hexagon skin cursor) moving in a circle, its round
		     glowing trail fading out behind it clockwise, then the name. On phones only the mark stays.
		     It rests in greyscale; each hover spins it one more turn forward while its colour fades in. -->
		<a
			href={resolve("/")}
			aria-label="BR Skins Hub, home"
			onpointerenter={spin}
			class="group flex items-center gap-2 justify-self-start rounded-sm text-text outline-offset-4 focus-visible:outline-2 focus-visible:outline-accent-color"
		>
			<svg
				viewBox="0 0 24 24"
				aria-hidden="true"
				class="size-6 overflow-visible grayscale transition-[rotate,filter] duration-700 ease-out group-hover:grayscale-0 group-focus-visible:grayscale-0"
				style:rotate="{turns * 360}deg"
			>
				<defs>
					<!-- Trail dot: pale yellow core fading out to nothing at the edge. -->
					<radialGradient id="wm-trail">
						<stop offset="0" stop-color="#ffffc8" />
						<stop offset="0.45" stop-color="#ffff00" stop-opacity="0.9" />
						<stop offset="1" stop-color="#ffff00" stop-opacity="0" />
					</radialGradient>
					<radialGradient id="wm-glow">
						<stop offset="0.4" stop-color="#ffff00" stop-opacity="0.45" />
						<stop offset="1" stop-color="#ffff00" stop-opacity="0" />
					</radialGradient>
					<radialGradient id="wm-hex">
						<stop offset="0" stop-color="#ffffa8" />
						<stop offset="1" stop-color="#f2e600" />
					</radialGradient>
				</defs>

				<!-- Trail, oldest first, on a clockwise arc around the centre. -->
				<circle cx="9.25" cy="17.89" r="1.6" fill="url(#wm-trail)" opacity="0.25" />
				<circle cx="5.72" cy="13.68" r="2" fill="url(#wm-trail)" opacity="0.42" />
				<circle cx="6.68" cy="8.27" r="2.4" fill="url(#wm-trail)" opacity="0.62" />
				<circle cx="11.43" cy="5.52" r="2.8" fill="url(#wm-trail)" opacity="0.85" />

				<!-- Cursor: glow, faceted hexagon, bright centre. -->
				<circle cx="16.6" cy="7.4" r="6.4" fill="url(#wm-glow)" />
				<polygon
					points="16.6,3.2 20.24,5.3 20.24,9.5 16.6,11.6 12.96,9.5 12.96,5.3"
					fill="url(#wm-hex)"
					stroke="#ffff6e"
					stroke-width="0.6"
					stroke-linejoin="round"
				/>
				<path
					d="M16.6 7.4 L16.6 3.2 M16.6 7.4 L20.24 5.3 M16.6 7.4 L20.24 9.5 M16.6 7.4 L16.6 11.6 M16.6 7.4 L12.96 9.5 M16.6 7.4 L12.96 5.3"
					stroke="#ffffc0"
					stroke-width="0.4"
					stroke-opacity="0.6"
				/>
				<circle cx="16.6" cy="7.4" r="1" fill="#ffffe6" />
			</svg>
			<span
				aria-hidden="true"
				class="text-body-strong leading-none tracking-[-0.01em] whitespace-nowrap max-sm:hidden"
			>
				<span class="font-[750]">BR</span> Skins Hub
			</span>
		</a>
		<div class="flex">
			<Button variant="ghost" href="/">
				<Icon name="user-round" />
				Players
			</Button>
			<Button variant="ghost" href="/skins">
				<Icon name="brush" />
				Skins
			</Button>
			{#if user?.is_admin}
				<Button variant="ghost" href="/dashboard">
					<Icon name="layout-dashboard" />
					Dashboard
				</Button>
			{/if}
		</div>
		<div class="justify-self-end">
			<UserIcon />
		</div>
	</div>
</nav>
