<script lang="ts">
	import { visibleSections } from "../../(admin)/dashboard/sections";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import InboxBell from "$comp/inbox-bell.svelte";
	import LanguageSwitch from "$comp/language-switch.svelte";
	import Wordmark from "$comp/wordmark.svelte";
	import UserIcon from "./user-icon.svelte";

	let { isFloating }: { isFloating: boolean } = $props();

	const user = $derived(page.data.user);
</script>

<!-- Always the width of the page; scrolling only adds the see-through background, blur and shadow. -->
<nav
	class="flex h-11 w-full max-w-5xl items-center justify-center rounded-b-md transition-[background-color,box-shadow,backdrop-filter] duration-slow ease-out [view-transition-name:navbar] motion-reduce:transition-none {isFloating
		? 'bg-surface/75 shadow-[0_1px_8px_var(--crust)] backdrop-blur-md'
		: 'bg-surface'}"
>
	<!-- Three columns keep the links centred whatever the sides hold. -->
	<div
		class="flex w-full max-w-5xl items-center justify-between px-2 max-sm:px-4 sm:grid sm:grid-cols-[1fr_auto_1fr]"
	>
		<Wordmark />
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
