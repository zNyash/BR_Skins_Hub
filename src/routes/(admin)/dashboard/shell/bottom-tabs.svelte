<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { Icon } from "@brskins/ui/icon";
	import { t } from "$lib/i18n/t.svelte";

	import { visibleSections } from "../sections";

	// Only the sections this person's role can use.
	const tabs = $derived(
		visibleSections(page.data.user?.role, page.data.user?.translator).map((s) => ({
			href: resolve(s.path as "/dashboard"),
			label: t(s.label),
			icon: s.icon,
			exact: s.id === "home"
		}))
	);

	const isActive = (tab: { href: string; exact?: boolean }) =>
		tab.exact ? page.url.pathname === tab.href : page.url.pathname.startsWith(tab.href);
</script>

<nav
	aria-label={t("dashboard.title")}
	style:grid-template-columns="repeat({tabs.length}, minmax(0, 1fr))"
	class="grid shrink-0 bg-layer-1 pb-[env(safe-area-inset-bottom)]"
>
	{#each tabs as tab (tab.href)}
		<a
			href={tab.href}
			class="flex min-h-14 flex-col items-center justify-center gap-1 text-label {isActive(tab)
				? 'bg-layer-3 text-accent-color'
				: 'text-text-muted'}"
			aria-current={isActive(tab) ? "page" : undefined}
		>
			<Icon name={tab.icon} class="size-5" />
			{tab.label}
		</a>
	{/each}
</nav>
