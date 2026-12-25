<script lang="ts">
	import { ContextMenu as ContextMenuPrimitive } from "bits-ui";
	import { cn } from "@brskins/ui/utils";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: ContextMenuPrimitive.SubContentProps = $props();
</script>

<ContextMenuPrimitive.SubContent
	bind:ref
	data-slot="context-menu-sub-content"
	class={cn(
		"min-w-32 origin-(--bits-floating-transform-origin) popup-float rounded-md border bg-popover p-1 text-popover-foreground shadow-lg duration-fast",
		className
	)}
	{...restProps}
/>
