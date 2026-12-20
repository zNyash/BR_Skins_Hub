<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "@brskins/ui/utils";

	let {
		label,
		description,
		id,
		class: className,
		children,
		ref = $bindable(null),
		...rest
	}: WithElementRef<Omit<HTMLAttributes<HTMLDivElement>, "id">> & {
		label: string;
		description?: string;
		/** The control's id: the label becomes its `<label for>`, and the description gets
		 * `<id>-description` for the control's `aria-describedby`. */
		id?: string;
		children?: Snippet;
	} = $props();
</script>

<div
	bind:this={ref}
	{...rest}
	class={cn("flex min-h-14 flex-wrap items-center gap-4 p-4 min-[900px]:flex-nowrap", className)}
>
	<div class="flex min-w-0 flex-1 flex-col gap-1">
		{#if id}
			<label for={id} class="text-body-strong">{label}</label>
		{:else}
			<span class="text-body-strong">{label}</span>
		{/if}
		{#if description}
			<span id={id && `${id}-description`} class="text-caption text-text-muted">
				{description}
			</span>
		{/if}
	</div>
	{#if children}
		<div class="flex shrink-0 items-center gap-2">{@render children()}</div>
	{/if}
</div>
