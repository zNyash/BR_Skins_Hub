<script lang="ts">
	import { Command as CommandPrimitive } from "bits-ui";
	import { cn } from "@brskins/ui/utils";

	export type CommandRootApi = CommandPrimitive.Root;

	let {
		api = $bindable(null),
		ref = $bindable(null),
		value = $bindable(""),
		class: className,
		...restProps
	}: CommandPrimitive.RootProps & {
		api?: CommandRootApi | null;
	} = $props();
</script>

<CommandPrimitive.Root
	bind:this={api}
	bind:value
	bind:ref
	data-slot="command"
	class={cn(
		"flex size-full flex-col overflow-hidden rounded-md bg-layer-2 p-1 text-text",
		className
	)}
	{...restProps}
/>
