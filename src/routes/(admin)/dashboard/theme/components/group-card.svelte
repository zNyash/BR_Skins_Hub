<script lang="ts">
	import type { Snippet } from "svelte";
	import { cn } from "@brskins/ui/utils";
	import { Icon } from "@brskins/ui/icon";

	let {
		title,
		icon,
		open = $bindable(false),
		summary,
		children
	}: {
		title: string;
		icon: string;
		open?: boolean;
		summary?: Snippet;
		children: Snippet;
	} = $props();

	const bodyId = $props.id();
</script>

<section class="flex flex-col gap-4 rounded-lg bg-layer-1 p-4">
	<h2 class="text-card-title">
		<button
			type="button"
			class="-m-4 flex w-[calc(100%+2rem)] items-center gap-3 rounded-lg p-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color"
			aria-expanded={open}
			aria-controls={bodyId}
			onclick={() => (open = !open)}
		>
			<span
				class="flex size-8 shrink-0 items-center justify-center rounded-md bg-layer-2 text-accent-color"
			>
				<Icon name={icon} class="size-4" />
			</span>
			<span class={cn("min-w-0 flex-1", open ? "text-accent-color" : "text-text")}>{title}</span>
			{#if summary}
				<span class="text-caption text-text-muted">{@render summary()}</span>
			{/if}
			<Icon
				name="chevron-down"
				class={cn(
					"size-4 text-text-muted transition-transform duration-fast ease-out",
					open && "rotate-180"
				)}
			/>
		</button>
	</h2>
	{#if open}
		<div id={bodyId} class="flex flex-col gap-4">
			{@render children()}
		</div>
	{/if}
</section>
