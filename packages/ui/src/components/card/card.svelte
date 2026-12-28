<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "@brskins/ui/utils";
	import { Icon } from "../icon";
	import { Popover } from "../popover";
	import { FadeText } from "../fade-text";

	let {
		title,
		caption,
		icon,
		image,
		level = 3,
		trailing,
		imageLabel = (title) => `Bigger photo of ${title}`,
		class: className,
		children,
		ref = $bindable(null),
		...rest
	}: WithElementRef<Omit<HTMLAttributes<HTMLElement>, "title">> & {
		title?: string;
		/** Small muted text after the title, e.g. the kind of thing the title names. */
		caption?: string;
		icon?: string;
		/** A picture in place of the icon. */
		image?: string;
		level?: 2 | 3;
		trailing?: Snippet;
		/** Screen-reader name of the photo button. */
		imageLabel?: (title: string) => string;
		children: Snippet;
	} = $props();

	const titleId = $props.id();
</script>

<svelte:element
	this={title ? "section" : "div"}
	bind:this={ref}
	{...rest}
	aria-labelledby={title ? titleId : undefined}
	class={cn("flex flex-col gap-3 rounded-lg bg-layer-1 p-4", className)}
>
	{#if title || trailing}
		<div class="flex items-center gap-3">
			{#if image}
				<!-- Hover (or tap) shows the photo at a size you can actually see. -->
				<Popover class="p-2" motion="fade">
					{#snippet trigger(props)}
						<button
							{...props}
							type="button"
							aria-label={imageLabel(title ?? "")}
							class="shrink-0 rounded-md popover-trigger"
						>
							<img src={image} alt="" class="size-10 rounded-md bg-layer-2 object-contain" />
						</button>
					{/snippet}
					<img src={image} alt="" class="size-64 rounded-md bg-layer-2 object-contain" />
				</Popover>
			{:else if icon}
				<div
					class="flex size-8 shrink-0 items-center justify-center rounded-md bg-layer-2 text-accent-color"
				>
					<Icon name={icon} class="size-4" />
				</div>
			{/if}
			{#if title}
				<!-- One line each, never wrapped: a long name fades out and shows in full on hover.
				     The caption sits under the title, so it never pushes the title onto two lines. -->
				<div class="flex min-w-0 flex-1 flex-col gap-1">
					<svelte:element this={`h${level}`} id={titleId} class="min-w-0">
						<FadeText text={title} class="text-card-title text-accent-color" />
					</svelte:element>
					{#if caption}
						<FadeText text={caption} class="text-caption text-text-muted" />
					{/if}
				</div>
			{/if}
			{#if trailing}
				<div class="ml-auto flex items-center gap-2">{@render trailing()}</div>
			{/if}
		</div>
	{/if}
	{@render children()}
</svelte:element>
