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

	// The button is as wide as its label, and the segments fold down to exactly that.
	let menu = $state<HTMLElement | null>(null);
	let menuWidth = $state(0);
	$effect(() => {
		if (!menu) return;
		const button = menu;
		const observer = new ResizeObserver(() => (menuWidth = button.offsetWidth));
		observer.observe(button);
		return () => observer.disconnect();
	});
</script>

<!-- A view choice, not a filter: segmented from sm up, one menu button on phones, where five
     labelled buttons don't fit and icons alone would need the very context this adds. -->
<!-- Both are always there and swap at sm: the segments fold into the button, or out of it. -->
<div class="show-control relative" style:--menu-width="{menuWidth}px">
	<ToggleGroup.Root
		type="single"
		aria-label={t("public.players.show")}
		bind:value={() => value, (next: string) => next && next !== value && onchange(next as Show)}
		spacing={1}
		class="segments flex gap-0.5 rounded-md bg-layer-1 p-0.5"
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
			bind:ref={menu}
			class="menu flex h-8 shrink-0 items-center gap-1 rounded-md bg-layer-1 px-3 text-caption font-medium whitespace-nowrap text-text hover:bg-layer-2 focus-visible:outline-2 focus-visible:outline-accent-color"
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
</div>

<style>
	/* The bar folds in 250ms. Its old labels leave in the first 80ms and the new ones come in after,
	   so two texts never show on top of each other. */
	.show-control > :global(.segments) {
		clip-path: inset(-4px round var(--radius-md));
		transition:
			clip-path 250ms var(--ease-drawer),
			visibility 0s;
	}
	.show-control > :global(.segments > *) {
		transition:
			opacity 170ms var(--ease-out) 80ms,
			color var(--duration-fast),
			background-color var(--duration-fast);
	}
	.show-control > :global(.menu) {
		z-index: 1;
		transition:
			opacity 170ms var(--ease-out) 80ms,
			background-color var(--duration-fast),
			visibility 0s;
	}

	/* The one not in use takes no room, and hides once the swap is over. */
	@media (width < 40rem) {
		.show-control > :global(.segments) {
			position: absolute;
			top: 0;
			right: 0;
			visibility: hidden;
			clip-path: inset(0 0 0 calc(100% - var(--menu-width)) round var(--radius-md));
			transition-delay: 0s, 250ms;
		}
		.show-control > :global(.segments > *) {
			opacity: 0;
			transition-duration: 80ms;
			transition-delay: 0s;
		}
	}
	@media (width >= 40rem) {
		.show-control > :global(.menu) {
			position: absolute;
			top: 0;
			right: 0;
			visibility: hidden;
			opacity: 0;
			transition-duration: 80ms, 0s, 0s;
			transition-delay: 0s, 0s, 80ms;
		}
	}

	/* Reduced motion: the bar doesn't fold, the labels just fade. */
	:global(:where(html[data-reduced-motion])) .show-control > :global(.segments) {
		transition-property: visibility;
		transition-delay: 0s;
	}
</style>
