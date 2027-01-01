<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import type { ReportTarget } from "$lib/reports";
	import { preloadSettingsWindow } from "$lib/settings/open-settings";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import { cn } from "@brskins/ui/utils";
	import ReportDialog from "./report-dialog.svelte";

	// The "…" for signed-in people: Report, plus staff's extra items. By default it floats at the
	// top right of a profile banner or a skin preview: the parent is the positioned `group`, and the
	// button shows on its hover (always on touch, where there's no hover). `inline` puts it in a
	// card header instead. `dashboardHref` only for staff who may open the target's dashboard
	// editor, `onEditTheme` only for staff who may edit the player's theme; `canReport` is off on
	// the person's own page. The parent leaves it out when it would be empty.
	// `onToggleEdit` / `onOpenSettings`: the profile's Edit and Settings, shown here only on phones,
	// where the tab row has no room for them. With nothing else in it, the menu is phones-only.
	let {
		target,
		canReport = true,
		dashboardHref,
		onEditTheme,
		editing = false,
		onToggleEdit,
		onOpenSettings,
		inline = false
	}: {
		target: ReportTarget;
		canReport?: boolean;
		dashboardHref?: string;
		onEditTheme?: () => void;
		editing?: boolean;
		onToggleEdit?: () => void;
		onOpenSettings?: () => void;
		inline?: boolean;
	} = $props();

	let reporting = $state(false);
	const phoneOnly = $derived(!canReport && !dashboardHref && !onEditTheme);

	function onOpenChange(open: boolean) {
		if (open && onOpenSettings) preloadSettingsWindow();
	}
</script>

<div
	class={cn(
		!inline &&
			"absolute top-3 right-3 z-10 opacity-0 transition-opacity duration-fast group-hover:opacity-100 focus-within:opacity-100 pointer-coarse:opacity-100",
		phoneOnly && "sm:hidden"
	)}
>
	<DropdownMenu.Root {onOpenChange}>
		<DropdownMenu.Trigger>
			{#snippet child({ props })}
				<Button
					{...props}
					variant={inline ? "ghost" : "secondary"}
					size={inline ? "icon-sm" : "icon"}
					aria-label={t("errors.report_form.menu", { name: target.name })}
					class={cn(!inline && "bg-surface/80 backdrop-blur-sm hover:bg-layer-3")}
				>
					<Icon name="ellipsis" />
				</Button>
			{/snippet}
		</DropdownMenu.Trigger>
		<DropdownMenu.Content align="end" class="w-auto">
			{#if onToggleEdit}
				<DropdownMenu.Item onSelect={onToggleEdit} class="sm:hidden">
					<Icon name="pencil" class="size-4" />
					{t(editing ? "profile.edit.on" : "profile.edit.off")}
					{#if editing}<span class="ml-auto size-2 rounded-full bg-accent-color"></span>{/if}
				</DropdownMenu.Item>
			{/if}
			{#if onOpenSettings}
				<DropdownMenu.Item onSelect={onOpenSettings} class="sm:hidden">
					<Icon name="settings" class="size-4" />
					{t("profile.tab.settings")}
				</DropdownMenu.Item>
			{/if}
			{#if dashboardHref}
				<DropdownMenu.Item>
					{#snippet child({ props })}
						<!-- The page builds dashboardHref with resolve() already. -->
						<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
						<a {...props} href={dashboardHref}>
							<Icon name="layout-dashboard" class="size-4" />
							<span class="whitespace-nowrap">{t("errors.report_form.dashboard")}</span>
						</a>
					{/snippet}
				</DropdownMenu.Item>
			{/if}
			{#if onEditTheme}
				<DropdownMenu.Item onSelect={onEditTheme}>
					<Icon name="palette" class="size-4" />
					<span class="whitespace-nowrap">{t("profile.theme.edit")}</span>
				</DropdownMenu.Item>
			{/if}
			{#if canReport}
				<DropdownMenu.Item onSelect={() => (reporting = true)}>
					<Icon name="flag" class="size-4" />
					{t("errors.report_form.open")}
				</DropdownMenu.Item>
			{/if}
		</DropdownMenu.Content>
	</DropdownMenu.Root>
</div>

{#if canReport}
	<ReportDialog bind:open={reporting} {target} />
{/if}
