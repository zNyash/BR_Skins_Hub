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
		onclick,
		...rest
	}: WithElementRef<Omit<HTMLAttributes<HTMLSpanElement>, "onclick">> & {
		/** Makes the text a button. A cut-off one then shows in full on hover only. */
		onclick?: (event: MouseEvent) => void;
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

	function clickOnKey(event: KeyboardEvent) {
		if (event.key !== "Enter" && event.key !== " ") return;
		event.preventDefault();
		(event.currentTarget as HTMLElement).click();
	}
</script>

<Popover hover={overflowing} pin={overflowing && !onclick} class="max-w-80 px-2 py-1">
	{#snippet trigger(props)}
		<!-- The outer span is the trigger, so the popover-trigger outline hugs the text: the inner
		     one carries the padding that gives descenders room, and clips and fades the text. `class` goes on both: layout (flex-1)
		     matters outside, the text style and `trim` matter on the text itself. -->
		<!-- A real button handles its own keys; a cut-off span has to act like one. -->
		<svelte:element
			this={onclick ? "button" : "span"}
			bind:this={ref}
			{...rest}
			{...props}
			{...onclick
				? {
						type: "button",
						onclick: (event: MouseEvent & { currentTarget: HTMLElement }) => {
							props.onclick?.(event);
							onclick(event);
						}
					}
				: {}}
			{...!onclick && overflowing ? { role: "button", tabindex: 0, onkeydown: clickOnKey } : {}}
			class={cn(
				"block min-w-0",
				overflowing && "cursor-default popover-trigger",
				onclick && "max-w-full cursor-pointer text-left hover:underline",
				className
			)}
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
		</svelte:element>
	{/snippet}
	{text}
</Popover>
