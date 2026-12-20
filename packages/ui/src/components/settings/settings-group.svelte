<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "@brskins/ui/utils";

	let {
		title,
		description,
		danger = false,
		class: className,
		children,
		ref = $bindable(null),
		...rest
	}: WithElementRef<Omit<HTMLAttributes<HTMLElement>, "title">> & {
		title: string;
		description?: string;
		/** The group whose actions can't be undone: its title takes the error color. */
		danger?: boolean;
		children: Snippet;
	} = $props();

	const titleId = $props.id();
</script>

<section
	bind:this={ref}
	{...rest}
	aria-labelledby={titleId}
	class={cn("flex flex-col gap-2", className)}
>
	<div class="flex flex-col gap-1">
		<h3
			id={titleId}
			class={cn(
				"text-caption font-semibold tracking-wide uppercase",
				danger ? "text-error" : "text-text-muted"
			)}
		>
			{title}
		</h3>
		{#if description}
			<p class="text-caption text-text-muted">{description}</p>
		{/if}
	</div>
	<!-- One block of rows, split by a one-pixel line a layer above it. -->
	<div class="flex flex-col rounded-lg bg-layer-2 [&>*+*]:shadow-[0_-1px_0_0_var(--layer-3)]">
		{@render children()}
	</div>
</section>
