<script lang="ts">
	import type { Snippet } from "svelte";
	import { detectLink, hasBlankLink, isBlankLink, normalizeLink, type LinkType } from "$lib/links";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Select from "@brskins/ui/primitives/select";

	const LINK_TYPES: LinkType[] = [
		"twitter",
		"twitch",
		"kick",
		"youtube",
		"github",
		"discord",
		"custom"
	];

	let {
		links = $bindable(),
		children
	}: { links: { type: LinkType; value: string }[]; children?: Snippet } = $props();

	// A pasted or typed platform URL picks its platform right away. Other sites become Custom only
	// on leaving the field, so a half-typed URL ("https://t") doesn't flip the row mid-word.
	function follow(link: { type: LinkType; value: string }, value: string) {
		const detected = detectLink(value);
		if (detected && detected.type !== "custom") link.type = detected.type;
	}

	// On leaving the field, a platform URL is cut down to its handle (what gets saved anyway).
	function tidy(link: { type: LinkType; value: string }) {
		Object.assign(link, normalizeLink(link));
	}
</script>

{#each links as link, i (i)}
	<div class="flex items-center gap-2">
		<Select.Root type="single" bind:value={link.type}>
			<Select.Trigger
				class="w-28 bg-layer-2 capitalize hover:bg-layer-3 data-[state=open]:bg-layer-3"
				aria-label="Link type">{link.type}</Select.Trigger
			>
			<Select.Content>
				{#each LINK_TYPES as type (type)}
					<Select.Item value={type} class="capitalize">{type}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		<Input
			aria-label="Link"
			aria-invalid={isBlankLink(link) || undefined}
			bind:value={link.value}
			oninput={(event) => follow(link, event.currentTarget.value)}
			onchange={() => tidy(link)}
			placeholder="URL or username"
			class="bg-layer-2"
		/>
		<Button
			variant="secondary"
			size="icon"
			aria-label="Remove link"
			onclick={() => links.splice(i, 1)}
		>
			<Icon name="trash" />
		</Button>
	</div>
{:else}
	<p class="text-body text-text-muted">No links yet.</p>
{/each}
{#if hasBlankLink(links)}
	<p class="text-caption text-error">Fill in or remove the empty link before saving.</p>
{/if}
<div class="mt-auto flex items-center justify-between gap-2 pt-1">
	<Button variant="secondary" onclick={() => links.push({ type: "custom", value: "" })}>
		<Icon name="plus" />
		Add link
	</Button>
	{@render children?.()}
</div>
