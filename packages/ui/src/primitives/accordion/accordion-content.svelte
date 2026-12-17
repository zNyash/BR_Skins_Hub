<script lang="ts">
	import { Accordion as AccordionPrimitive } from "bits-ui";
	import { cn, type WithoutChild } from "@brskins/ui/utils.js";

	let {
		ref = $bindable(null),
		class: className,
		children,
		...restProps
	}: WithoutChild<AccordionPrimitive.ContentProps> = $props();
</script>

<AccordionPrimitive.Content
	bind:ref
	data-slot="accordion-content"
	class="overflow-hidden motion-reduce:animate-none data-open:animate-accordion-down data-closed:animate-accordion-up"
	{...restProps}
>
	<div class={cn(className)}>
		{@render children?.()}
	</div>
</AccordionPrimitive.Content>
