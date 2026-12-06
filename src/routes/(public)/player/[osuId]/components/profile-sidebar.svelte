<script lang="ts">
	import { toast } from "svelte-sonner";
	import { LINK_ICONS, normalizeLink } from "$lib/links";
	import type { PlayerWithSkins } from "$lib/types";
	import { Card } from "@brskins/ui/card";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Textarea } from "@brskins/ui/primitives/textarea";
	import { hasDescription } from "../profile-tabs";
	import LinkButton from "./link-button.svelte";
	import { errorMessage, saveProfile } from "../save-profile";
	import { guardUnsaved } from "../unsaved-guard.svelte";

	const BIO_MAX = 200;

	let {
		player,
		editable,
		onReadMore
	}: {
		player: PlayerWithSkins;
		editable: boolean;
		onReadMore: () => void;
	} = $props();

	let editing = $state(false);
	let draft = $state("");
	let saving = $state(false);

	guardUnsaved(
		() => editing && draft !== (player.bio ?? ""),
		() => (editing = false)
	);

	// Stored links can be URLs in any form, even on the wrong platform: shown as what they are.
	const links = $derived((player.links ?? []).map(normalizeLink));
	let linksOpen = $state(false);
	const length = $derived(draft.trim().length);

	function startEditing() {
		draft = player.bio ?? "";
		editing = true;
	}

	async function save() {
		saving = true;
		try {
			await saveProfile(player.osu_id, { bio: draft });
			editing = false;
		} catch (err) {
			toast.error(errorMessage(err, "Couldn't save your bio"));
		} finally {
			saving = false;
		}
	}

	// Switching the Edit toggle off closes the editor (after asking, if it had unsaved text).
	$effect(() => {
		if (!editable) editing = false;
	});
</script>

<aside
	aria-label="Player"
	class="flex max-w-80 shrink-0 grow basis-64 flex-col gap-4 pt-4 max-md:max-w-none"
>
	{#if player.bio || hasDescription(player.description) || editable}
		<Card title="Bio" level={2}>
			{#snippet trailing()}
				{#if editable && !editing && player.bio}
					<Button variant="ghost" size="icon-sm" aria-label="Edit bio" onclick={startEditing}>
						<Icon name="pencil" />
					</Button>
				{/if}
			{/snippet}

			{#if editable && editing}
				<Textarea aria-label="Bio" rows={4} class="bg-layer-2" bind:value={draft} />
				<div class="flex items-center gap-2">
					<span class="text-caption {length > BIO_MAX ? 'text-error' : 'text-text-muted'}">
						{length}/{BIO_MAX}
					</span>
					<Button variant="secondary" size="sm" class="ml-auto" onclick={() => (editing = false)}>
						Cancel
					</Button>
					<Button size="sm" disabled={saving || length > BIO_MAX} onclick={save}>
						{#if saving}<Icon name="loader-circle" class="animate-spin" />{/if}
						Save
					</Button>
				</div>
			{:else if player.bio}
				<p class="text-body whitespace-pre-line">{player.bio}</p>
			{:else if editable}
				<button
					type="button"
					class="w-fit text-body text-text-muted hover:text-text"
					onclick={startEditing}
				>
					Add a short bio
				</button>
			{/if}

			{#if !(editable && editing) && hasDescription(player.description)}
				<button
					type="button"
					class="w-fit text-body-strong text-accent-color hover:underline"
					onclick={onReadMore}
				>
					Read more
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
					<span class="text-card-title text-accent-color">Links</span>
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
						aria-label="Links"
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
