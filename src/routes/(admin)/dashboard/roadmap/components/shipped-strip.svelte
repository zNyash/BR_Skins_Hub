<script lang="ts">
	import { locale } from "$lib/i18n/t.svelte";
	import { intlLocale } from "$lib/i18n/core";
	import { formatDay } from "@brskins/ui/dates";
	import { Icon } from "@brskins/ui/icon";
	import { LucideIcon } from "@brskins/ui/lucide-icon";
	import type { TreeCard } from "$convex/lib/roadmap";

	let {
		cards,
		expanded = $bindable(false),
		fill = false,
		onOpen
	}: {
		cards: TreeCard[];
		expanded?: boolean;
		/** Takes the whole width and can't fold (the phone's Shipped page). */
		fill?: boolean;
		onOpen: (id: string) => void;
	} = $props();

	const newest = $derived([...cards].sort((a, b) => (b.shipped_at ?? 0) - (a.shipped_at ?? 0)));
</script>

{#if expanded}
	<section
		aria-label="Shipped"
		class="flex min-h-0 shrink-0 flex-col gap-2 rounded-lg bg-crust p-2 {fill ? 'w-full' : 'w-72'}"
	>
		<header class="flex items-center gap-2 px-2 pt-1">
			<h2 class="text-label tracking-wide text-success uppercase">Shipped</h2>
			<span class="text-caption text-text-muted tabular-nums">{cards.length}</span>
			<button
				type="button"
				hidden={fill}
				class="ml-auto rounded-sm p-1 text-text-muted hover:bg-layer-2 hover:text-text"
				aria-label="Fold Shipped"
				onclick={() => (expanded = false)}
			>
				<Icon name="chevron-right" class="size-4" />
			</button>
		</header>
		<ul class="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto overscroll-contain">
			{#each newest as card (card._id)}
				<li>
					<button
						type="button"
						class="flex w-full items-start gap-2 rounded-md px-2 py-2 text-left hover:bg-layer-2"
						onclick={() => onOpen(card._id)}
					>
						{#if card.icon}
							<LucideIcon name={card.icon} class="mt-0.5 size-4 shrink-0 text-success" />
						{:else}
							<Icon name="check" class="mt-0.5 size-4 shrink-0 text-success" />
						{/if}
						<span class="min-w-0 flex-1">
							<span class="line-clamp-2 text-body break-words">{card.title}</span>
							{#if card.shipped_at}
								<span class="text-caption text-text-muted tabular-nums">
									{formatDay(card.shipped_at, intlLocale(locale()))}
								</span>
							{/if}
						</span>
					</button>
				</li>
			{/each}
		</ul>
	</section>
{:else}
	<button
		type="button"
		class="flex w-12 shrink-0 flex-col items-center gap-2 rounded-lg bg-crust py-3 text-success hover:bg-layer-1"
		aria-label="Show {cards.length} shipped cards"
		onclick={() => (expanded = true)}
	>
		<Icon name="package-check" class="size-4" />
		<span class="text-label tracking-wide uppercase [writing-mode:vertical-rl]">
			Shipped · {cards.length}
		</span>
	</button>
{/if}
