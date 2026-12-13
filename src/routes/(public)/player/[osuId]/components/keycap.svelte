<script lang="ts">
	import { capLabel, type Keybind } from "$lib/setup/keybinds";
	import { Icon } from "@brskins/ui/icon";

	let { key }: { key: Keybind } = $props();

	const ICONS = { key: undefined, mouse: "mouse", text: "pen-tool" } as const;
	const icon = $derived(ICONS[key.kind]);
</script>

<!-- Mouse buttons read M1/M2 so two fit the tile; typed names truncate. The full name is the
     tooltip and what screen readers hear. -->
<span
	title={key.label}
	class="inline-flex h-7 max-w-32 min-w-7 shrink-0 items-center justify-center gap-1.5 rounded-sm bg-layer-4 px-2 text-body font-medium text-text shadow-[0_2px_0_var(--color-layer-1)] ring-1 ring-layer-5"
>
	{#if icon}<Icon name={icon} class="size-3.5 shrink-0 text-text-muted" />{/if}
	<span class="truncate" aria-hidden="true">{capLabel(key)}</span>
	<span class="sr-only">{key.label}</span>
</span>
