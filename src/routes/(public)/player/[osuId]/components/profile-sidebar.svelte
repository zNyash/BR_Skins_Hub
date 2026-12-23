<script lang="ts">
	import { LINK_ICONS, normalizeLink } from "$lib/links";
	import { t } from "$lib/i18n/t.svelte";
	import type { PlayerWithSkins } from "$lib/types";
	import { Card } from "@brskins/ui/card";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { hasDescription } from "../profile-tabs";
	import LinkButton from "./link-button.svelte";
	import { BIO_MAX } from "$lib/limits";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import { sendProfile } from "../save-profile";

	let {
		player,
		editable,
		onReadMore,
		class: className
	}: {
		player: PlayerWithSkins;
		editable: boolean;
		onReadMore: () => void;
		class?: string;
	} = $props();

	const bio = createDraft<string>({
		loaded: () => player.bio ?? "",
		isChanged: (draft, base) => draft !== base,
		problem: (draft) => (draft.trim().length > BIO_MAX ? t("profile.bio.too_long") : null),
		send: (draft) => sendProfile({ bio: draft })
	});

	registerEditor({
		isDirty: () => editable && bio.isDirty(),
		reset: bio.reset,
		save: bio.save
	});

	// Stored links can be URLs in any form, even on the wrong platform: shown as what they are.
	const links = $derived((player.links ?? []).map(normalizeLink));
	let linksOpen = $state(false);
	const length = $derived(bio.draft.trim().length);
</script>

<aside
	aria-label={t("public.profile.sidebar")}
	class={cn(
		"flex max-w-80 shrink-0 grow basis-64 flex-col gap-4 pt-4 max-md:max-w-none",
		className
	)}
>
	{#if player.bio || hasDescription(player.description) || editable}
		<Card title={t("public.profile.bio")} level={2}>
			{#if editable}
				<Textarea
					aria-label={t("public.profile.bio")}
					rows={4}
					class="bg-layer-2"
					bind:value={bio.draft}
				/>
				<span class="text-caption {length > BIO_MAX ? 'text-error' : 'text-text-muted'}">
					{length}/{BIO_MAX}
				</span>
			{:else if player.bio}
				<p class="text-body whitespace-pre-line">{player.bio}</p>
			{/if}

			{#if !editable && hasDescription(player.description)}
				<button
					type="button"
					class="w-fit text-body-strong text-accent-color hover:underline"
					onclick={onReadMore}
				>
					{t("public.profile.read_more")}
				</button>
			{/if}
		</Card>
	{/if}

	{#if links.length > 0}
		<!-- Phones: a card that folds the links away, so the skins start sooner. Wider: a plain list. -->
		<div class="flex flex-col max-md:rounded-lg max-md:bg-layer-1">
			<h2 class="md:hidden">
				<button
					type="button"
					class="flex min-h-11 w-full items-center gap-3 px-4 py-3 text-start"
					aria-expanded={linksOpen}
					aria-controls="player-links"
					onclick={() => (linksOpen = !linksOpen)}
				>
					<span class="text-card-title text-accent-color">{t("public.profile.links")}</span>
					<!-- Stays in place and fades, so the header never reflows while the card moves. -->
					<span aria-hidden="true" class="folded-icons flex items-center gap-2 text-text-muted">
						{#each links as link, i (i)}
							<Icon name={LINK_ICONS[link.type]} class="size-4" />
						{/each}
					</span>
					<Icon name="chevron-down" class="chevron ml-auto size-4 text-text-muted" />
				</button>
			</h2>
			<div class="links-body" data-open={linksOpen || undefined}>
				<div>
					<ul
						id="player-links"
						aria-label={t("public.profile.links")}
						class="flex flex-wrap gap-2 max-md:px-4 max-md:pb-4"
					>
						{#each links as link, i (i)}
							<li style:--i={i}>
								<!-- Inside the phone card: a step lighter than it, and a touch smaller (40px). -->
								<LinkButton
									type={link.type}
									value={link.value}
									class="max-md:h-10 max-md:bg-layer-2 max-md:hover:bg-layer-3"
								/>
							</li>
						{/each}
					</ul>
				</div>
			</div>
		</div>
	{/if}
</aside>

<style>
	/* Phones only (below md, where the card folds). Wider screens show the plain list, untouched. */
	@media (width < 48rem) {
		/* The card grows to its content: 0fr → 1fr animates the height without measuring it. */
		.links-body {
			display: grid;
			grid-template-rows: 0fr;
			transition: grid-template-rows 220ms var(--ease-out);
		}
		.links-body[data-open] {
			grid-template-rows: 1fr;
		}
		.links-body > div {
			min-height: 0;
			overflow: hidden;
		}

		/* Closed: out of the tab order and the accessibility tree once the fold has finished. */
		.links-body li {
			opacity: 0;
			translate: 0 -4px;
			visibility: hidden;
			transition:
				opacity 120ms var(--ease-out),
				translate 120ms var(--ease-out),
				visibility 0s 220ms;
		}
		/* Open: the buttons settle in one after another, 30ms apart, while the card grows. */
		.links-body[data-open] li {
			opacity: 1;
			translate: 0 0;
			visibility: visible;
			transition:
				opacity 200ms var(--ease-out) calc(var(--i) * 30ms + 40ms),
				translate 200ms var(--ease-out) calc(var(--i) * 30ms + 40ms),
				visibility 0s;
		}

		.folded-icons {
			transition: opacity 150ms var(--ease-out);
		}
		[aria-expanded="true"] .folded-icons {
			opacity: 0;
		}

		button :global(.chevron) {
			transition: rotate 220ms var(--ease-out);
		}
		[aria-expanded="true"] :global(.chevron) {
			rotate: 180deg;
		}
	}

	/* Reduced motion: no growing or sliding, the buttons just fade in place. */
	@media (width < 48rem) and (prefers-reduced-motion: reduce) {
		.links-body,
		button :global(.chevron) {
			transition: none;
		}
		.links-body li,
		.links-body[data-open] li {
			translate: none;
			transition-property: opacity, visibility;
			transition-delay: 0s;
		}
	}
</style>
