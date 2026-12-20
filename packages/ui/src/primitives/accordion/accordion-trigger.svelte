<script lang="ts">
	import { Accordion as AccordionPrimitive } from "bits-ui";
	import ChevronRightIcon from "@lucide/svelte/icons/chevron-right";
	import { cn, type WithoutChild } from "@brskins/ui/utils.js";

	// `chevronClass` styles the chevron (e.g. to fade it with a label); it turns a quarter when open.
	let {
		ref = $bindable(null),
		class: className,
		chevronClass,
		level = 3,
		children,
		...restProps
	}: WithoutChild<AccordionPrimitive.TriggerProps> & {
		level?: AccordionPrimitive.HeaderProps["level"];
		chevronClass?: string;
	} = $props();
</script>

<AccordionPrimitive.Header {level} class="flex">
	<AccordionPrimitive.Trigger
		data-slot="accordion-trigger"
		bind:ref
		class={cn(
			"group/accordion-trigger flex flex-1 items-center gap-2 rounded-md text-left text-body outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent-color focus-visible:outline-solid disabled:pointer-events-none disabled:opacity-50",
			className
		)}
		{...restProps}
	>
		{@render children?.()}
		<ChevronRightIcon
			data-slot="accordion-trigger-icon"
			class={cn(
				"pointer-events-none size-4 shrink-0 text-text-muted transition-transform duration-fast ease-out group-aria-expanded/accordion-trigger:rotate-90 motion-reduce:transition-none",
				chevronClass
			)}
		/>
	</AccordionPrimitive.Trigger>
</AccordionPrimitive.Header>
