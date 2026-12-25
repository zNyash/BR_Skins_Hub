<script lang="ts">
	import type { Snippet } from "svelte";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn } from "@brskins/ui/utils";

	// Every dashboard section sits in this frame, so the title starts at the same left edge
	// everywhere (the list panes use the same padding). "column" pages share one content width;
	// "full" pages (theme, roadmap) take the whole width; `scroll={false}` lets the body fill the
	// height and scroll on its own.
	let {
		title,
		intro,
		actions,
		width = "column",
		scroll = true,
		ref = $bindable(),
		class: className,
		children,
		...rest
	}: HTMLAttributes<HTMLDivElement> & {
		title: string;
		intro?: string | Snippet;
		actions?: Snippet;
		width?: "column" | "full";
		scroll?: boolean;
		ref?: HTMLElement;
		children: Snippet;
	} = $props();
</script>

<div
	bind:this={ref}
	class={cn("h-full p-4 min-[900px]:p-6", scroll ? "overflow-y-auto" : "flex flex-col", className)}
	{...rest}
>
	<div
		class={cn(
			"flex flex-col gap-6",
			width === "column" && "max-w-3xl",
			!scroll && "min-h-0 flex-1"
		)}
	>
		<header class="flex flex-wrap items-center gap-3">
			<div class="flex min-w-0 flex-1 flex-col gap-2">
				<h1 class="text-page-title">{title}</h1>
				{#if typeof intro === "string"}
					<p class="text-body text-text-muted">{intro}</p>
				{:else if intro}
					{@render intro()}
				{/if}
			</div>
			{@render actions?.()}
		</header>
		{#if scroll}
			{@render children()}
		{:else}
			<div class="flex min-h-0 flex-1 flex-col gap-4">{@render children()}</div>
		{/if}
	</div>
</div>
