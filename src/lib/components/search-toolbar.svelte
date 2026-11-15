<script lang="ts" generics="T, C">
	import type { Snippet } from "svelte";
	import { tick } from "svelte";
	import { browser } from "$app/environment";
	import { goto } from "$app/navigation";
	import { Command as CommandPrimitive } from "bits-ui";
	import Icon from "$comp/icon.svelte";
	import Button from "$comp/ui/button/button.svelte";
	import * as Command from "$comp/ui/command";
	import * as InputGroup from "$comp/ui/input-group";
	import type { ListQuery } from "$lib/hooks/list-query.svelte";
	import { replaceToken } from "$lib/search/edit";
	import { tokenAt } from "$lib/search/parse";
	import { suggest, type Suggestion } from "$lib/search/suggest";
	import { modKey } from "$lib/platform";
	import { cn } from "$lib/utils";

	let {
		list,
		placeholder,
		total,
		countAction,
		children,
		onPick
	}: {
		list: ListQuery<T, C>;
		placeholder: string;
		total?: number;
		/** A small control on the right of the "x of y shown" line, e.g. "Show hidden skins". */
		countAction?: Snippet;
		children?: Snippet;
		/** Replaces opening `config.href(item)` when an item suggestion is picked. */
		onPick?: (item: T) => void;
	} = $props();

	let root = $state<HTMLElement | null>(null);
	let input = $state<HTMLInputElement | null>(null);
	let panel = $state<HTMLElement | null>(null);
	let open = $state(false);
	let caret = $state(0);
	let scrollLeft = $state(0);

	const text = $derived(list.query.value);
	// The hints only show in the open panel, so the server's "Ctrl" never needs to match.
	const openKeys = `${modKey(browser ? navigator : undefined)}+Enter`;

	const suggestions = $derived(
		open
			? suggest(text, caret, list.config, list.items, list.ctx)
			: { items: [] as T[], filters: [] as Suggestion[] }
	);
	const showPanel = $derived(
		open && (suggestions.items.length > 0 || suggestions.filters.length > 0)
	);
	// The first row is highlighted whenever the suggestions change, so Enter picks it.
	let highlighted = $derived.by(() => {
		if (suggestions.items.length) return "item-0";
		const first = suggestions.filters.find((s) => s.kind === "filter");
		return first ? `filter-${first.insert}` : "";
	});
	const filterHeading = $derived(tokenAt(text, caret).key === "sort" ? "Sort by" : "Filters");

	/** The query split into plain gaps and tokens, drawn behind the (transparent) input text. */
	const segments = $derived.by(() => {
		const out: { text: string; status?: "text" | "filter" | "invalid"; key?: string }[] = [];
		let at = 0;
		for (const t of list.resolved.tokens) {
			if (t.start > at) out.push({ text: text.slice(at, t.start) });
			const raw = text.slice(t.start, t.end);
			if (t.status === "filter") {
				const colon = raw.indexOf(":") + 1;
				out.push({ status: t.status, key: raw.slice(0, colon), text: raw.slice(colon) });
			} else {
				out.push({ status: t.status, text: raw });
			}
			at = t.end;
		}
		if (at < text.length) out.push({ text: text.slice(at) });
		return out;
	});

	// The list floats in the top layer (popover API), under the field, like device-picker.
	$effect(() => {
		if (!panel || !root) return;
		const el = panel;
		const field = root.querySelector("[data-slot=input-group]");
		if (!field) return;
		const place = () => {
			const r = field.getBoundingClientRect();
			el.style.left = `${r.left}px`;
			el.style.width = `${r.width}px`;
			el.style.top = `${r.bottom + 4}px`;
			el.style.maxHeight = `${Math.max(window.innerHeight - r.bottom - 12, 120)}px`;
		};
		el.showPopover();
		place();
		window.addEventListener("scroll", place, true);
		window.addEventListener("resize", place);
		return () => {
			window.removeEventListener("scroll", place, true);
			window.removeEventListener("resize", place);
			if (el.matches(":popover-open")) el.hidePopover();
		};
	});

	function sync() {
		if (!input) return;
		caret = input.selectionStart ?? input.value.length;
		scrollLeft = input.scrollLeft;
	}

	// The query also changes from outside (?q= on load, chip taps): re-read caret and scroll then.
	$effect(() => {
		void text;
		sync();
	});

	async function pickFilter(insert: string) {
		const next = replaceToken(text, caret, insert);
		list.query.value = next.text;
		await tick();
		input?.focus();
		input?.setSelectionRange(next.caret, next.caret);
		sync();
	}

	function pickItem(item: T) {
		open = false;
		if (onPick) onPick(item);
		// Config hrefs are built with resolve() already.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		else if (list.config.href) goto(list.config.href(item));
	}

	function clear() {
		list.query.value = "";
		open = false;
		input?.focus();
	}

	/**
	 * Tab: the highlighted (else first) filter suggestion, or a space after a complete filter. Only
	 * while the suggestions are open: tabbing through a field the user didn't touch moves focus on.
	 */
	function complete(): boolean {
		if (!open) return false;
		const at = tokenAt(text, caret);
		// Nothing typed at the caret: Tab keeps moving focus.
		if (!at.raw) return false;
		const filters = suggestions.filters.filter((s) => s.kind === "filter");
		const chosen = filters.find((s) => highlighted === `filter-${s.insert}`) || filters[0];
		// A suggestion equal to what's typed is nothing to complete (e.g. `sort:name`, `tag:anime`).
		if (chosen && chosen.insert.toLowerCase() !== at.raw.toLowerCase()) {
			pickFilter(chosen.insert);
			open = true;
			return true;
		}
		const token = list.resolved.tokens.find((t) => t.start < caret && caret <= t.end);
		if (token?.status !== "filter" || /\s/.test(text[token.end] ?? "")) return false;
		list.query.value = text.slice(0, token.end) + " " + text.slice(token.end);
		tick().then(() => {
			input?.setSelectionRange(token.end + 1, token.end + 1);
			sync();
		});
		return true;
	}

	/** Ctrl/Cmd+Enter: the highlighted item, or the first one when a filter row is highlighted. */
	function openItem() {
		const items = suggest(text, caret, list.config, list.items, list.ctx).items;
		const index = open && highlighted.startsWith("item-") ? Number(highlighted.slice(5)) : 0;
		const item = items[index] ?? items[0];
		if (item) pickItem(item);
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.altKey) {
			if (complete()) event.preventDefault();
		} else if (event.key === "Enter") {
			// Keep the Command from picking the row: Enter only shows the (already live) results.
			event.preventDefault();
			event.stopPropagation();
			if (event.ctrlKey || event.metaKey) openItem();
			else open = false;
		} else if (event.key === "Escape") {
			// Only an empty, closed field lets Escape through, e.g. to close a dialog around it.
			// stopPropagation is needed: bits-ui's escape layer ignores defaultPrevented.
			if (!showPanel && !text) return;
			event.preventDefault();
			event.stopPropagation();
			if (showPanel) open = false;
			else list.query.value = "";
		} else if (event.key === "Home" || event.key === "End") {
			// Keep Home/End for the caret; the Command would move the highlight instead.
			event.stopPropagation();
		} else if (!open && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
			open = true;
		}
	}

	function handleFocusout(event: FocusEvent) {
		if (!root?.contains(event.relatedTarget as Node | null)) open = false;
	}
</script>

<div class="flex flex-col gap-2">
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<div bind:this={root} onfocusout={handleFocusout}>
		<Command.Root
			shouldFilter={false}
			bind:value={highlighted}
			vimBindings={false}
			class="overflow-visible rounded-none bg-transparent p-0"
		>
			<!-- No flex-1: in the Command's column it would set the height to 0 and squash the field. -->
			<InputGroup.Root>
				<InputGroup.Addon>
					<Icon name="search" class="size-4" />
				</InputGroup.Addon>
				<div class="relative flex min-w-0 flex-1 self-stretch">
					<!-- The tokens, under the input; same font, padding and scroll as its text. -->
					<div
						aria-hidden="true"
						class="pointer-events-none absolute inset-0 flex items-center overflow-hidden px-2 text-body whitespace-pre text-text"
					>
						<div style:translate="{-scrollLeft}px 0">
							{#each segments as s, i (i)}
								{#if s.status === "filter"}
									<span data-status="filter" class="-mx-1 rounded-sm bg-layer-3 px-1"
										><span class="text-text-muted">{s.key}</span>{s.text}</span
									>
								{:else if s.status === "invalid"}
									<span
										data-status="invalid"
										class="underline decoration-error decoration-wavy underline-offset-4"
										>{s.text}</span
									>
								{:else if s.status === "text"}
									<span data-status="text">{s.text}</span>
								{:else}{s.text}{/if}
							{/each}
						</div>
					</div>
					<CommandPrimitive.Input>
						{#snippet child({ props })}
							<input
								{...props}
								bind:this={input}
								bind:value={list.query.value}
								data-slot="input-group-control"
								{placeholder}
								aria-label={placeholder}
								aria-expanded={showPanel}
								autocomplete="off"
								spellcheck="false"
								class="relative h-full w-full min-w-0 bg-transparent px-2 text-body text-transparent caret-text outline-none selection:bg-accent-color/30 placeholder:text-text-muted"
								oninput={() => {
									open = true;
									sync();
								}}
								onpointerdown={() => (open = true)}
								onkeydown={handleKeydown}
								onfocus={sync}
								onkeyup={sync}
								onclick={sync}
								onselect={sync}
								onscroll={sync}
							/>
						{/snippet}
					</CommandPrimitive.Input>
				</div>
				<InputGroup.Addon align="inline-end">
					{#if text}
						<Button size="icon-xs" variant="ghost" aria-label="Clear search" onclick={clear}>
							<Icon name="x" class="size-4" />
						</Button>
					{/if}
				</InputGroup.Addon>
			</InputGroup.Root>

			{#if showPanel}
				<!-- Keeps the input focused while a row is clicked, so blur only means "clicked elsewhere". -->
				<!-- svelte-ignore a11y_no_static_element_interactions -->
				<div
					bind:this={panel}
					popover="manual"
					class="suggestions fixed m-0 flex flex-col overflow-hidden rounded-lg bg-layer-2 p-1 text-text shadow-float"
					onmousedown={(event) => event.preventDefault()}
				>
					<Command.List class="max-h-none min-h-0">
						{#if suggestions.items.length}
							<CommandPrimitive.Group>
								<CommandPrimitive.GroupHeading class="px-2 pt-2 pb-1 text-label text-text-muted">
									{list.config.itemsHeading ?? "Items"}
								</CommandPrimitive.GroupHeading>
								<CommandPrimitive.GroupItems>
									{#each suggestions.items as item, i (i)}
										{@const image = list.config.image?.(item)}
										{@const caption = list.config.caption?.(item, list.resolved.text)}
										<Command.Item
											value="item-{i}"
											class="min-h-9 px-2 py-1"
											onSelect={() => pickItem(item)}
										>
											{#if image}
												<div
													class={cn(
														"shrink-0 overflow-hidden bg-layer-3",
														image.shape === "avatar"
															? "size-7 shape-squircle rounded-md"
															: "h-7 w-11 rounded-sm"
													)}
												>
													{#if image.src}
														<img
															src={image.src}
															alt=""
															loading="lazy"
															class="size-full object-cover"
														/>
													{/if}
												</div>
											{/if}
											<div class="flex min-w-0 flex-1 flex-col">
												<span class="truncate text-body-strong">
													{list.config.label?.(item) ?? String(item)}
												</span>
												{#if caption}
													<span class="truncate text-caption text-text-muted">{caption}</span>
												{/if}
											</div>
											<span
												class="hidden shrink-0 rounded-sm bg-layer-3 px-1 text-caption text-text-muted pointer-fine:group-data-selected/command-item:inline"
											>
												{openKeys}
											</span>
										</Command.Item>
									{/each}
								</CommandPrimitive.GroupItems>
							</CommandPrimitive.Group>
						{/if}
						{#if suggestions.filters.length}
							<CommandPrimitive.Group>
								<CommandPrimitive.GroupHeading class="px-2 pt-2 pb-1 text-label text-text-muted">
									{filterHeading}
								</CommandPrimitive.GroupHeading>
								<CommandPrimitive.GroupItems>
									{#each suggestions.filters as s, i (i)}
										{#if s.kind === "filter"}
											<Command.Item
												value="filter-{s.insert}"
												class="min-h-9 px-2 py-1"
												onSelect={() => pickFilter(s.insert)}
											>
												<code class="shrink-0 font-mono text-body-strong text-accent-color">
													{s.insert}
												</code>
												<span class="ml-auto truncate text-right text-caption text-text-muted">
													{s.label}
												</span>
											</Command.Item>
										{:else}
											<div class="flex flex-col gap-2 p-2 text-caption text-text-muted">
												<span>{s.label}</span>
												<span class="flex flex-wrap gap-2">
													{#each s.examples as example (example)}
														<span class="rounded-sm bg-layer-3 px-2 font-mono text-text">
															{example}
														</span>
													{/each}
												</span>
											</div>
										{/if}
									{/each}
								</CommandPrimitive.GroupItems>
							</CommandPrimitive.Group>
						{/if}
					</Command.List>
					<!-- Keyboard hints only where there is a keyboard-and-mouse setup (phones have no Tab/Ctrl). -->
					<p
						class="mt-1 hidden border-t border-layer-3 px-2 pt-2 pb-1 text-caption text-text-muted pointer-fine:block"
					>
						Tab complete · Enter search ·
						{#if suggestions.items.length}{openKeys} open ·{/if}
						Esc close
					</p>
				</div>
			{/if}
		</Command.Root>
	</div>
	{#if total !== undefined || countAction}
		<div class="flex items-center justify-between gap-2">
			{#if total !== undefined}
				<p class="text-caption text-text-muted tabular-nums">
					{list.results.length} of {total} shown
				</p>
			{/if}
			{#if countAction}
				<div class="ml-auto flex items-center gap-3">{@render countAction()}</div>
			{/if}
		</div>
	{/if}
	{@render children?.()}
</div>

<style>
	/* Rise/fade in when the browser opens the popover (@starting-style); closing stays instant. */
	@media (prefers-reduced-motion: no-preference) {
		.suggestions:popover-open {
			transition:
				opacity 150ms cubic-bezier(0.16, 1, 0.3, 1),
				translate 150ms cubic-bezier(0.16, 1, 0.3, 1);
		}

		@starting-style {
			.suggestions:popover-open {
				opacity: 0;
				translate: 0 -4px;
			}
		}
	}
</style>
