<script lang="ts">
	import { resolve } from "$app/paths";
	import { page } from "$app/state";
	import { t } from "$lib/i18n/t.svelte";
	import { logout } from "$lib/logout";
	import { preloadSettingsWindow } from "$lib/settings/open-settings";
	import type { AuthUser } from "$lib/types";
	import Avatar from "$comp/avatar.svelte";
	import InboxBell from "$comp/inbox-bell.svelte";
	import LanguageSwitch from "$comp/language-switch.svelte";
	import IOsuStandard from "$comp/icons/i-osu-standard.svelte";
	import { Icon } from "@brskins/ui/icon";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { cn } from "@brskins/ui/utils";
	import { profileMenuItems, roleLabel, type MenuItem } from "./profile-menu-items";

	// You at the bottom of the rail: avatar, name, role and the inbox bell; the row opens the
	// account menu. `inline` (the phone drawer): the items open in place under the row and the bell
	// calls `onbell` (the inbox sheet lives outside the drawer). `compact`: the collapsed rail,
	// avatar only, unread messages as a dot on it.
	let {
		user,
		compact = false,
		inline = false,
		menuOpen = $bindable(false),
		// Written here, read by the parent through bind:.
		// eslint-disable-next-line no-useless-assignment
		inboxOpen = $bindable(false),
		onbell,
		onnavigate
	}: {
		user: AuthUser;
		compact?: boolean;
		inline?: boolean;
		menuOpen?: boolean;
		/** The inbox popover is open. */
		inboxOpen?: boolean;
		onbell?: () => void;
		onnavigate?: () => void;
	} = $props();

	const items = $derived(profileMenuItems(user));

	// Settings is one click away once either menu is open, so its code is fetched ahead.
	$effect(() => {
		if (menuOpen) preloadSettingsWindow();
	});

	// The drawer closes first: Settings opens over the page, not over the drawer.
	function selectInDrawer(select: () => void) {
		onnavigate?.();
		select();
	}
	const unread = $derived(page.data.inbox?.unread ?? 0);
	const fade = $derived(
		cn(
			"transition-opacity ease-out motion-reduce:transition-none",
			compact ? "pointer-events-none opacity-0 duration-fast" : "opacity-100 delay-60 duration-base"
		)
	);
	const tall = $derived(inline ? "h-11" : "h-8");
	const itemRow = $derived(
		cn(
			"flex w-full items-center gap-3 rounded-sm px-2 text-body text-text-muted hover:bg-layer-3 hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color",
			tall
		)
	);
</script>

{#snippet who()}
	<span class="relative shrink-0">
		<Avatar
			osuId={user.osu_id}
			name={user.username}
			avatarUrl={user.avatar_url}
			hue={user.look.hue}
			size="xs"
			class="size-8!"
		/>
		{#if compact && unread > 0}
			<span
				class="absolute -top-0.5 -right-0.5 size-2.5 rounded-full bg-accent-color ring-2 ring-layer-1"
			></span>
		{/if}
	</span>
	<span class={cn("flex min-w-0 flex-1 flex-col text-left", fade)}>
		<span class="truncate text-body-strong text-text">{user.username}</span>
		<span class="truncate text-caption text-text-muted">{t(roleLabel(user))}</span>
	</span>
{/snippet}

{#snippet itemIcon(item: MenuItem)}
	{#if item.id === "osu"}
		<IOsuStandard class="size-4 shrink-0" />
	{:else}
		<Icon name={item.icon} class="size-4 shrink-0" />
	{/if}
{/snippet}

<!-- Marks a link that leaves the site. -->
{#snippet externalMark(item: MenuItem)}
	{#if "external" in item && item.external}
		<Icon name="external-link" class="ml-auto size-4 shrink-0 text-text-muted" />
	{/if}
{/snippet}

{#snippet itemContent(item: MenuItem)}
	{@render itemIcon(item)}{t(item.label)}{@render externalMark(item)}
{/snippet}

{#snippet bell()}
	{#if onbell}
		<button
			type="button"
			class={cn(
				"relative flex size-11 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color",
				fade
			)}
			aria-label={unread > 0 ? t("inbox.unread", { count: unread }) : t("inbox.label")}
			onclick={onbell}
		>
			<Icon name="bell" class="size-5" />
			{#if unread > 0}
				<span
					class="absolute top-2.5 right-2.5 size-2 rounded-full bg-accent-color ring-2 ring-layer-1"
				></span>
			{/if}
		</button>
	{:else}
		<InboxBell
			onopenchange={(v) => (inboxOpen = v)}
			class={cn(
				"flex size-8 shrink-0 items-center justify-center rounded-md text-text-muted hover:bg-layer-3 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color",
				fade
			)}
		/>
	{/if}
{/snippet}

{#if inline}
	<div class="flex flex-col">
		<div class="flex items-center gap-1">
			<button
				type="button"
				class="flex h-13 min-w-0 flex-1 items-center gap-3 rounded-md px-2 hover:bg-layer-2"
				aria-expanded={menuOpen}
				aria-label={t("dashboard.profile_menu")}
				onclick={() => (menuOpen = !menuOpen)}
			>
				{@render who()}
				<Icon
					name="chevron-down"
					class={cn(
						"size-4 shrink-0 text-text-muted transition-transform duration-fast",
						menuOpen && "rotate-180"
					)}
				/>
			</button>
			{@render bell()}
		</div>
		{#if menuOpen}
			<div class="flex flex-col gap-0.5 py-1">
				{#each items as item (item.id)}
					{#if "onSelect" in item}
						<button type="button" class={itemRow} onclick={() => selectInDrawer(item.onSelect)}>
							{@render itemContent(item)}
						</button>
					{:else}
						<!-- The hrefs come resolved from profileMenuItems (or are the osu! site). -->
						<a
							{...{ href: item.href, target: item.external ? "_blank" : undefined }}
							class={itemRow}
							onclick={onnavigate}>{@render itemContent(item)}</a
						>
					{/if}
				{/each}
				<LanguageSwitch item class={itemRow} />
				<a href={resolve("/")} class={itemRow}
					><Icon name="arrow-left" class="size-4 shrink-0" />{t("dashboard.back_to_site")}</a
				>
				<div class="mx-2 my-1 h-px bg-layer-3"></div>
				<button type="button" class={itemRow} onclick={logout}
					><Icon name="log-out" class="size-4 shrink-0" />{t("public.user.logout")}</button
				>
			</div>
		{/if}
	</div>
{:else}
	<div class="flex items-center gap-1">
		<DropdownMenu.Root bind:open={menuOpen}>
			<DropdownMenu.Trigger
				class="flex h-12 min-w-0 flex-1 items-center gap-3 rounded-md px-2 hover:bg-layer-2 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color aria-expanded:bg-layer-2"
				aria-label={t("dashboard.profile_menu")}
			>
				{@render who()}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content side="top" align="start" class="w-56">
				<DropdownMenu.Group>
					{#each items as item (item.id)}
						{#if "onSelect" in item}
							<DropdownMenu.Item onSelect={item.onSelect}>
								{@render itemContent(item)}
							</DropdownMenu.Item>
						{:else}
							<DropdownMenu.Item>
								{#snippet child({ props })}
									<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
									<a {...props} href={item.href} target={item.external ? "_blank" : undefined}
										>{@render itemContent(item)}</a
									>
								{/snippet}
							</DropdownMenu.Item>
						{/if}
					{/each}
					<DropdownMenu.Item closeOnSelect={false}>
						{#snippet child({ props })}
							<LanguageSwitch item {...props} />
						{/snippet}
					</DropdownMenu.Item>
					<DropdownMenu.Item>
						{#snippet child({ props })}
							<a {...props} href={resolve("/")}
								><Icon name="arrow-left" class="size-4" />{t("dashboard.back_to_site")}</a
							>
						{/snippet}
					</DropdownMenu.Item>
					<DropdownMenu.Separator />
					<DropdownMenu.Item onSelect={logout}>
						<Icon name="log-out" class="size-4" />
						{t("public.user.logout")}
					</DropdownMenu.Item>
				</DropdownMenu.Group>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
		{@render bell()}
	</div>
{/if}
