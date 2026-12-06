<script lang="ts">
	import { Dialog as DialogPrimitive } from "bits-ui";
	import { cn } from "@brskins/ui/utils";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DialogPrimitive.DescriptionProps = $props();
</script>

<DialogPrimitive.Description
	bind:ref
	data-slot="dialog-description"
	class={cn(
		"text-sm text-text-muted *:[a]:underline *:[a]:underline-offset-4 *:[a]:hover:text-text",
		className
	)}
	{...restProps}
/>
