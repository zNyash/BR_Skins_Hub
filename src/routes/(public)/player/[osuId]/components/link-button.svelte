<script lang="ts">
	import { toast } from "svelte-sonner";
	import { t } from "$lib/i18n/t.svelte";
	import { LINK_ICONS, LINK_NAMES, linkTarget, type LinkType } from "$lib/links";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";

	let {
		type,
		value,
		class: className
	}: { type: LinkType; value: string; class?: string } = $props();

	// Discord copies the username instead of linking. Only its icon reports the result (a check, or
	// an alert next to the toast), so the username stays put and the chip never changes width.
	let copyState = $state<"idle" | "copied" | "failed">("idle");
	let resetTimer: ReturnType<typeof setTimeout> | undefined;

	// The non-clickable span gets no press shrink.
	const classes =
		"flex h-11 items-center gap-2 rounded-md bg-layer-1 px-3 text-body hover:bg-layer-2 focus-visible:outline-2 focus-visible:outline-accent-color min-[900px]:h-9";

	const target = $derived(linkTarget(type, value));
	// Several links can share a handle ("znyash" on Twitch, Kick…): the tooltip and the
	// screen-reader name say which platform each one is.
	const site = $derived(type === "custom" ? t("public.link.website") : LINK_NAMES[type]);
	const name = $derived(`${site}: ${target.label}`);

	async function copy() {
		clearTimeout(resetTimer);
		try {
			await navigator.clipboard.writeText(target.label);
			copyState = "copied";
		} catch {
			copyState = "failed";
			toast.error(t("public.link.copy_failed"), {
				description: t("public.link.copy_failed_detail")
			});
		}
		resetTimer = setTimeout(() => (copyState = "idle"), 1500);
	}
</script>

{#snippet content(icon: string, label: string, iconClass = "text-accent-color")}
	<Icon name={icon} class={cn("size-4 shrink-0", iconClass)} />
	<span class="truncate">{label}</span>
{/snippet}

{#if type === "discord"}
	<button
		type="button"
		class={cn(classes, "press", className)}
		title={t("public.link.copy_title", { name })}
		aria-label={t("public.link.copy_label", { name })}
		onclick={copy}
	>
		<!-- The three icons share one cell and crossfade, so swapping them never moves the label. -->
		<span class="grid shrink-0 place-items-center" data-state={copyState}>
			<Icon name={LINK_ICONS.discord} class="copy-icon idle size-4 text-accent-color" />
			<Icon name="check" class="copy-icon copied size-4 text-success" />
			<Icon name="circle-alert" class="copy-icon failed size-4 text-error" />
		</span>
		<span class="truncate">{target.label}</span>
	</button>
	<!-- The icon change is silent, so screen readers hear the result here. -->
	<span class="sr-only" aria-live="polite"
		>{copyState === "copied" ? t("public.link.copied") : ""}</span
	>
{:else if target.href}
	<!-- External profile link; resolve() is only for routes in this app. -->
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		href={target.href}
		target="_blank"
		rel="noopener noreferrer"
		class={cn(classes, "press", className)}
		title={name}
		aria-label={name}
	>
		{@render content(LINK_ICONS[type], target.label)}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<span class={cn(classes, className)} title={name}
		>{@render content(LINK_ICONS[type], target.label)}</span
	>
{/if}

<style>
	.grid > :global(.copy-icon) {
		grid-area: 1 / 1;
		opacity: 0;
		scale: 0.5;
		filter: blur(2px);
		transition:
			opacity 200ms var(--ease-out),
			scale 200ms var(--ease-out),
			filter 200ms var(--ease-out);
	}
	[data-state="idle"] > :global(.idle),
	[data-state="copied"] > :global(.copied),
	[data-state="failed"] > :global(.failed) {
		opacity: 1;
		scale: 1;
		filter: none;
	}

	/* Reduced motion: the icons just fade. */
	@media (prefers-reduced-motion: reduce) {
		.grid > :global(.copy-icon) {
			scale: 1;
			filter: none;
			transition: opacity 150ms ease;
		}
	}
</style>
