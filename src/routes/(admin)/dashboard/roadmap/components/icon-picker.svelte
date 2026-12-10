<script lang="ts">
	import { Icon } from "@brskins/ui/icon";
	import { LucideIcon, loadLucide, lucide } from "@brskins/ui/lucide-icon";
	import { Input } from "@brskins/ui/primitives/input";
	import * as Popover from "@brskins/ui/primitives/popover";
	import { searchIcons } from "../icon-search";

	let { icon, onPick }: { icon: string | undefined; onPick: (icon: string | null) => void } =
		$props();

	let open = $state(false);
	let query = $state("");
	const results = $derived(searchIcons(lucide.names, query, 120));

	function pick(name: string | null) {
		onPick(name);
		open = false;
		query = "";
	}
</script>

<Popover.Root bind:open onOpenChange={(o) => o && loadLucide()}>
	<Popover.Trigger
		aria-label={icon ? `Icon: ${icon}. Change it` : "Add an icon"}
		class="grid size-9 shrink-0 place-items-center rounded-md text-text-muted hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color data-[state=open]:bg-layer-2"
	>
		{#if icon}
			<LucideIcon name={icon} class="size-5 text-text" />
		{:else}
			<Icon name="smile-plus" class="size-5" />
		{/if}
	</Popover.Trigger>
	<Popover.Content align="start" class="flex w-80 flex-col gap-2 p-2">
		<!-- 16px on touch, or iOS zooms into the field. -->
		<Input
			bind:value={query}
			placeholder="Search Lucide icons"
			aria-label="Search icons"
			class="[@media(pointer:coarse)]:text-base"
		/>
		{#if !lucide.names.length}
			<p class="px-2 py-6 text-center text-caption text-text-muted">Loading icons…</p>
		{:else if !results.length}
			<p class="px-2 py-6 text-center text-caption text-text-muted">No icon matches "{query}"</p>
		{:else}
			<div class="grid max-h-64 grid-cols-8 gap-1 overflow-y-auto overscroll-contain">
				{#each results as name (name)}
					<button
						type="button"
						title={name}
						aria-label="Use {name}"
						class="grid aspect-square place-items-center rounded-sm text-text-muted hover:bg-layer-3 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color {name ===
						icon
							? 'bg-layer-3 text-text'
							: ''}"
						onclick={() => pick(name)}
					>
						<LucideIcon {name} class="size-4" />
					</button>
				{/each}
			</div>
		{/if}
		{#if icon}
			<button
				type="button"
				class="flex items-center gap-2 rounded-sm px-2 py-1 text-caption text-text-muted hover:bg-layer-3 hover:text-text"
				onclick={() => pick(null)}
			>
				<Icon name="x" class="size-3" />Remove icon
			</button>
		{/if}
	</Popover.Content>
</Popover.Root>
