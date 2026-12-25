<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from "bits-ui";
	import { cn } from "@brskins/ui/utils";

	let {
		ref = $bindable(null),
		class: className,
		...restProps
	}: DropdownMenuPrimitive.SubContentProps = $props();
</script>

<DropdownMenuPrimitive.SubContent
	bind:ref
	data-slot="dropdown-menu-sub-content"
	class={cn(
		"isolate z-50 w-auto min-w-36 origin-(--bits-floating-transform-origin) popup-float overflow-x-hidden overflow-y-auto rounded-md bg-layer-2 p-1 text-text shadow-float duration-fast outline-none",
		className
	)}
	{...restProps}
/>
