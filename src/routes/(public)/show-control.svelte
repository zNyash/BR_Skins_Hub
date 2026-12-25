<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { CARD_INFO } from "$lib/setup/setup";
	import { Icon } from "@brskins/ui/icon";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import * as ToggleGroup from "@brskins/ui/primitives/toggle-group";
	import { SHOW_OPTIONS, type Show } from "./show-device";

	let { value, onchange }: { value: Show; onchange: (value: Show) => void } = $props();

	const options = $derived(
		SHOW_OPTIONS.map((option) =>
			option === "setup"
				? { value: option, label: t("public.players.show_setup"), icon: "layout-grid" }
				: { value: option, label: t(CARD_INFO[option].title), icon: CARD_INFO[option].icon }
		)
	);
	const picked = $derived(options.find((option) => option.value === value) ?? options[0]);
</script>

<!-- A view choice, not a filter: segmented from sm up, one menu button on phones, where five
     labelled buttons don't fit and icons alone would need the very context this adds. -->
<ToggleGroup.Root
	type="single"
	aria-label={t("public.players.show")}
	bind:value={() => value, (next: string) => next && next !== value && onchange(next as Show)}
	spacing={1}
	class="hidden gap-0.5 rounded-md bg-layer-1 p-0.5 sm:flex"
>
	{#each options as option (option.value)}
		<ToggleGroup.Item
			value={option.value}
			class="h-7 gap-1 rounded-sm px-2 text-caption font-medium text-text-muted hover:bg-layer-2 hover:text-text focus-visible:ring-0 focus-visible:outline-2 focus-visible:outline-accent-color data-[state=on]:bg-layer-3 data-[state=on]:text-text"
		>
			<Icon name={option.icon} class="size-3.5" />
			{option.label}
		</ToggleGroup.Item>
	{/each}
</ToggleGroup.Root>
<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="flex h-8 shrink-0 items-center gap-1 rounded-md bg-layer-1 px-3 text-caption font-medium whitespace-nowrap text-text hover:bg-layer-2 focus-visible:outline-2 focus-visible:outline-accent-color sm:hidden"
	>
		<Icon name={picked.icon} class="size-3.5 text-text-muted" />
		{t("public.players.show_menu", { choice: picked.label })}
		<Icon name="chevron-down" class="size-3.5 text-text-muted" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="end" class="w-auto">
		<DropdownMenu.RadioGroup
			bind:value={() => value, (next: string) => next && onchange(next as Show)}
		>
			{#each options as option (option.value)}
				<DropdownMenu.RadioItem value={option.value}>
					<Icon name={option.icon} class="size-4 text-text-muted" />
					{option.label}
				</DropdownMenu.RadioItem>
			{/each}
		</DropdownMenu.RadioGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
