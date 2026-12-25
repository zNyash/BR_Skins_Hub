<script lang="ts">
	import { Switch } from "@brskins/ui/primitives/switch";
	import { cn } from "@brskins/ui/utils";

	// A yes/no setting in a setup editor: its label on top, like every other field, and the switch
	// in a box as tall as an input, so it lines up beside them in the grid.
	let {
		id,
		label,
		checked = $bindable(false),
		class: className
	}: { id: string; label: string; checked?: boolean; class?: string } = $props();
</script>

<div class={cn("flex min-w-0 flex-col gap-2", className)}>
	<label for={id} class="text-label">{label}</label>
	<span class="flex h-11 items-center min-[900px]:h-9">
		<Switch {id} bind:checked />
	</span>
</div>
