<script lang="ts">
	import type { Snippet } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { HTMLAttributes } from "svelte/elements";
	import { cn, type WithElementRef } from "@brskins/ui/utils";
	import { Popover } from "../popover";

	let {
		text,
		class: className = "",
		children,
		ref = $bindable(null),
		...rest
	}: WithElementRef<HTMLAttributes<HTMLSpanElement>> & {
		text: string;
		children?: Snippet;
	} = $props();

	let overflowing = $state(false);

	const watch: Attachment<HTMLElement> = (node) => {
		void text; // re-measure when the text changes
		const measure = () => (overflowing = node.scrollWidth > node.clientWidth + 1);
		const observer = new ResizeObserver(measure);
		observer.observe(node);
		measure();
		// The web font can swap in after the first measurement and change the text's width.
		document.fonts.ready.then(measure);
		return () => observer.disconnect();
	};
</script>

<Popover hover={overflowing} pin={overflowing} class="max-w-80 px-2 py-1">
	{#snippet trigger(props)}
		<!-- The outer span is the trigger, so the popover-trigger outline hugs the text: the inner
		     one carries the padding that gives descenders room, and clips and fades the text. `class` goes on both: layout (flex-1)
		     matters outside, the text style and `trim` matter on the text itself. -->
		<span
			bind:this={ref}
			{...rest}
			{...props}
			{...overflowing ? { role: "button", tabindex: 0 } : {}}
			onkeydown={(event) => {
				if (overflowing && (event.key === "Enter" || event.key === " ")) {
					event.preventDefault();
					event.currentTarget.click();
				}
			}}
			class={cn("block min-w-0", overflowing && "cursor-default popover-trigger", className)}
		>
			<span
				{@attach watch}
				class={cn(
					"-my-[0.5em] block min-w-0 overflow-hidden py-[0.5em] whitespace-nowrap",
					overflowing && "fade",
					className
				)}
			>
				{text}{@render children?.()}
			</span>
		</span>
	{/snippet}
	{text}
</Popover>
