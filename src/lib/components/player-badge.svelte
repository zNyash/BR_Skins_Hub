<script lang="ts">
	import type { Role } from "$convex/lib/roles";
	import { BADGES, STAFF, tierLabel, type PlayerBadge } from "$lib/badges";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Popover } from "@brskins/ui/popover";
	import { cn } from "@brskins/ui/utils";

	// A badge as a pill (profile header) or an icon (list rows). Pills open a popover saying what
	// the badge is for, since a tooltip never shows on a phone. `{ staff: role }` is the role badge.
	let { badge, compact = false }: { badge: PlayerBadge | { staff: Role }; compact?: boolean } =
		$props();

	const info = $derived("staff" in badge ? { ...STAFF[badge.staff], hue: null } : BADGES[badge.id]);
	const tier = $derived("staff" in badge ? "" : tierLabel(badge.tier));
	const label = $derived(t(info.labelKey));
	const name = $derived(tier ? `${label} ${tier}` : label);
	// Earned badges wear their own hue; staff stays neutral, apart from them.
	const style = $derived(
		info.hue === null
			? undefined
			: `--badge: oklch(0.82 0.13 ${info.hue}); --badge-bg: oklch(0.82 0.13 ${info.hue} / 0.14)`
	);
</script>

{#if compact}
	<span title={name} aria-label={name} role="img" {style} class="inline-flex">
		<Icon
			name={info.icon}
			class={cn("size-3.5", info.hue === null ? "text-text-muted" : "text-(--badge)")}
		/>
	</span>
{:else}
	<Popover class="flex max-w-60 flex-col gap-1 px-3 py-2">
		{#snippet trigger(props)}
			<button
				{...props}
				type="button"
				{style}
				class={cn(
					"inline-flex h-7 shrink-0 press items-center gap-1.5 rounded-full px-2.5 text-caption font-medium",
					info.hue === null ? "bg-layer-3 text-text" : "bg-(--badge-bg) text-(--badge)"
				)}
			>
				<Icon name={info.icon} class="size-3.5" />
				{name}
			</button>
		{/snippet}
		<p class="text-body-strong">{name}</p>
		<p class="text-caption text-text-muted">{t(info.descriptionKey)}</p>
	</Popover>
{/if}
