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
		"isolate z-50 min-w-36 origin-(--bits-floating-transform-origin) popup-float overflow-x-hidden overflow-y-auto rounded-md bg-layer-2 p-1 text-text shadow-float duration-fast outline-none",
		className
	)}
	{...restProps}
/>
