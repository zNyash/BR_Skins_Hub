<script lang="ts">
	import type { Snippet } from "svelte";
	import { t } from "$lib/i18n/t.svelte";
	import {
		detectLink,
		hasBlankLink,
		isBlankLink,
		LINK_NAMES,
		normalizeLink,
		type LinkType
	} from "$lib/links";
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
		layer = 2,
		children
	}: {
		links: { type: LinkType; value: string }[];
		/** The layer the controls sit on: one above whatever the editor is placed on. */
		layer?: 2 | 3;
		children?: Snippet;
	} = $props();

	const LAYERS = {
		2: { field: "bg-layer-2", raise: "hover:bg-layer-3 data-[state=open]:bg-layer-3", button: "" },
		3: {
			field: "bg-layer-3",
			raise: "hover:bg-layer-4 data-[state=open]:bg-layer-4",
			button: "bg-layer-3 hover:bg-layer-4"
		}
	};
	const layers = $derived(LAYERS[layer]);

	// A pasted or typed platform URL picks its platform right away. Other sites become Custom only
	// on leaving the field, so a half-typed URL ("https://t") doesn't flip the row mid-word.
	function follow(link: { type: LinkType; value: string }, value: string) {
		const detected = detectLink(value);
		if (detected && detected.type !== "custom") link.type = detected.type;
	}

	// Platforms keep their own names; only "custom" is a word to translate.
	const typeName = (type: LinkType) =>
		type === "custom" ? t("profile.links.custom") : LINK_NAMES[type];

	// On leaving the field, a platform URL is cut down to its handle (what gets saved anyway).
	function tidy(link: { type: LinkType; value: string }) {
		Object.assign(link, normalizeLink(link));
	}
</script>

{#each links as link, i (i)}
	<div class="flex items-center gap-2">
		<Select.Root type="single" bind:value={link.type}>
			<!-- A fixed column, so every row's text field starts at the same x. -->
			<Select.Trigger
				class="w-32 min-w-0 shrink-0 {layers.field} {layers.raise}"
				aria-label={t("profile.links.type")}
			>
				<span class="truncate">{typeName(link.type)}</span>
			</Select.Trigger>
			<Select.Content>
				{#each LINK_TYPES as type (type)}
					<Select.Item value={type}>{typeName(type)}</Select.Item>
				{/each}
			</Select.Content>
		</Select.Root>
		<Input
			aria-label={t("profile.links.link")}
			aria-invalid={isBlankLink(link) || undefined}
			bind:value={link.value}
			oninput={(event) => follow(link, event.currentTarget.value)}
			onchange={() => tidy(link)}
			placeholder={t("profile.links.placeholder")}
			class={layers.field}
		/>
		<Button
			variant="secondary"
			size="icon"
			class={layers.button}
			aria-label={t("profile.links.remove")}
			onclick={() => links.splice(i, 1)}
		>
			<Icon name="trash" />
		</Button>
	</div>
{:else}
	<p class="text-body text-text-muted">{t("profile.links.empty")}</p>
{/each}
{#if hasBlankLink(links)}
	<p class="text-caption text-error">{t("profile.links.blank_hint")}</p>
{/if}
<div class="mt-auto flex items-center justify-between gap-2 pt-1">
	<Button
		variant="secondary"
		class={layers.button}
		onclick={() => links.push({ type: "custom", value: "" })}
	>
		<Icon name="plus" />
		{t("profile.links.add")}
	</Button>
	{@render children?.()}
</div>
