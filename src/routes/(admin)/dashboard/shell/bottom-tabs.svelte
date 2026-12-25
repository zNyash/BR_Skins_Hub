<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import Avatar from "$comp/avatar.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { phoneTabs, sectionAt, type SectionId } from "../sections";
	import NavDrawer from "./nav-drawer.svelte";

	let { pending }: { pending: Partial<Record<SectionId, number>> } = $props();
	const pendingRequests = $derived(pending.requests ?? 0);

	const user = $derived(page.data.user);
	const tabs = $derived(phoneTabs(user?.role, user?.translator));
	const unread = $derived(page.data.inbox?.unread ?? 0);
	let drawer = $state(false);

	const isActive = (path: string, exact: boolean) =>
		exact
			? page.url.pathname === path || page.url.pathname === path + "/"
			: page.url.pathname === path || page.url.pathname.startsWith(path + "/");
	// "You" lights up while its drawer is open, or when the page has no tab of its own.
	const youActive = $derived(
		drawer || !tabs.some((s) => s.id === sectionAt(page.url.pathname)?.id)
	);

	const cell =
		"flex h-[50px] min-w-0 flex-col items-center justify-center gap-0.5 px-1 text-[10px] leading-3 font-medium select-none [-webkit-tap-highlight-color:transparent] [touch-action:manipulation]";
</script>

<nav
	aria-label={t("dashboard.title")}
	style:grid-template-columns="repeat({tabs.length + 1}, minmax(0, 1fr))"
	class="grid shrink-0 bg-layer-1 pb-[env(safe-area-inset-bottom)]"
>
	{#each tabs as s (s.id)}
		{@const active = isActive(s.path, s.id === "home")}
		<a
			href={resolve(s.path as "/dashboard")}
			class={cn(cell, active ? "text-accent-color" : "text-text-muted")}
			aria-current={active ? "page" : undefined}
		>
			<span
				class={cn(
					"relative flex h-[26px] w-11 items-center justify-center rounded-full",
					active && "bg-layer-3"
				)}
			>
				<Icon name={s.icon} class="size-5" />
				{#if s.id === "requests" && pendingRequests > 0}
					<span
						class="absolute -top-0.5 left-6 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent-color px-1 text-[10px] font-bold text-on-accent tabular-nums ring-2 ring-layer-1"
						>{pendingRequests}</span
					>
				{/if}
			</span>
			<span class="max-w-full truncate">{t(s.label)}</span>
		</a>
	{/each}
	{#if user}
		<button
			type="button"
			class={cn(cell, youActive ? "text-accent-color" : "text-text-muted")}
			aria-expanded={drawer}
			onclick={() => (drawer = true)}
		>
			<span class="relative flex h-[26px] w-11 items-center justify-center">
				<Avatar
					osuId={user.osu_id}
					name={user.username}
					avatarUrl={user.avatar_url}
					hue={user.look.hue}
					size="xs"
					class={cn("size-[22px]!", youActive && "outline-2 outline-offset-1 outline-accent-color")}
				/>
				{#if unread > 0}
					<span
						class="absolute top-0 left-[29px] size-2 rounded-full bg-accent-color ring-2 ring-layer-1"
					></span>
				{/if}
			</span>
			<span class="max-w-full truncate">{t("dashboard.you")}</span>
		</button>
	{/if}
</nav>

{#if user}
	<NavDrawer bind:open={drawer} {pending} />
{/if}
