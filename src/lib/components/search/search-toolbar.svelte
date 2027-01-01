<script lang="ts" generics="T, C">
	import { tick } from "svelte";
	import { browser } from "$app/environment";
	import { goto } from "$app/navigation";
	import { Command as CommandPrimitive } from "bits-ui";
	import type { Snippet } from "svelte";
	import { finishToken, replaceToken } from "$lib/search/edit";
	import { tokenAt } from "$lib/search/parse";
	import { suggest, type Suggestion } from "$lib/search/suggest";
	import { t } from "$lib/i18n/t.svelte";
	import { modKey } from "$lib/components/search/platform";
	import type { ListQuery } from "$lib/hooks/list-query.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { cn } from "@brskins/ui/utils";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Command from "@brskins/ui/primitives/command";
	import * as InputGroup from "@brskins/ui/primitives/input-group";

	let {
		list,
		placeholder,
		total,
		countAction,
		countLead,
		children,
		onPick,
		fieldClass
	}: {
		list: ListQuery<T, C>;
		placeholder: string;
		total?: number;
		countAction?: Snippet;
		/** Before the count, on the left of its line (the players list's Sort). */
		countLead?: Snippet;
		children?: Snippet;
		/** Replaces opening `config.href(item)` for Ctrl/Cmd+Enter's first result. */
		onPick?: (item: T) => void;
		/** Inside a dialog (layer 1) the field needs the next layer up to stand out. */
		fieldClass?: string;
	} = $props();

	let root = $state<HTMLElement | null>(null);
	let input = $state<HTMLInputElement | null>(null);
	let panel = $state<HTMLElement | null>(null);
	let open = $state(false);
	let caret = $state(0);
	let scrollLeft = $state(0);
	let focused = $state(false);
	// The hint only shows while the field is focused, so the server's "Ctrl" never needs to match.
	const openKeys = [modKey(browser ? navigator : undefined), "Enter"];

	const text = $derived(list.query.value);

	const suggestions: Suggestion[] = $derived(
		open ? suggest(text, caret, list.config, list.items, t) : []
	);
	const cards = $derived(
		suggestions.filter((s): s is Extract<Suggestion, { kind: "card" }> => s.kind === "card")
	);
	const showPanel = $derived(open && suggestions.length > 0);
	// The first card is highlighted whenever the suggestions change, so Tab and Enter pick it.
	let highlighted = $derived(cards[0] ? `card-${cards[0].insert}` : "");
	const heading = $derived(
		t(
			tokenAt(text, caret).key === "sort"
				? "public.search.heading_sort"
				: "public.search.heading_filters"
		)
	);
	const canOpen = $derived(Boolean(onPick || list.config.href));
	const showOpenHint = $derived(
		focused && canOpen && text.trim() !== "" && list.results.length > 0
	);

	/** The query split into plain gaps and tokens, drawn behind the (transparent) input text. */
	const segments = $derived.by(() => {
		const out: {
			text: string;
			status?: "text" | "filter" | "invalid" | "pending";
			key?: string;
		}[] = [];
		let at = 0;
		for (const t of list.parsed.tokens) {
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

	function sync() {
		if (!input) return;
		caret = input.selectionStart ?? input.value.length;
		scrollLeft = input.scrollLeft;
	}

	async function pickCard(insert: string, insertCaret?: number, final = false) {
		const next = replaceToken(text, caret, insert, insertCaret);
		// A finished filter gets a space after it, so the next word starts a new token.
		if (final && !/\s/.test(next.text[next.caret] ?? "")) {
			next.text = next.text.slice(0, next.caret) + " " + next.text.slice(next.caret);
			next.caret++;
		}
		list.query.value = next.text;
		await tick();
		input?.focus();
		input?.setSelectionRange(next.caret, next.caret);
		sync();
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
		if (pickHighlighted()) return true;
		if (!open || !tokenAt(text, caret).raw) return false;
		const token = list.parsed.tokens.find((t) => t.start < caret && caret <= t.end);
		if (token?.status !== "filter") return false;
		const next = finishToken(text, token.start, token.end);
		// Already closed and followed by a space: nothing to finish, so Tab moves focus on.
		if (next.text === text) return false;
		list.query.value = next.text;
		tick().then(() => {
			input?.setSelectionRange(next.caret, next.caret);
			sync();
		});
		return true;
	}

	/** Tab and Enter: the highlighted (else first) filter suggestion, like a click would. */
	function pickHighlighted(): boolean {
		if (!open) return false;
		const at = tokenAt(text, caret);
		if (!at.raw) return false;
		const chosen = cards.find((s) => highlighted === `card-${s.insert}`) || cards[0];
		// A card equal to what's typed is nothing to complete (e.g. `sort:name`, `tag:anime`).
		if (!chosen || chosen.insert.toLowerCase() === at.raw.toLowerCase()) return false;
		pickCard(chosen.insert, chosen.caret, chosen.final);
		return true;
	}

	// Ctrl/Cmd+Enter: the first result in the list, when the list links to pages.
	function openFirst() {
		const item = list.results[0];
		if (!item || !canOpen) return;
		open = false;
		if (onPick) onPick(item);
		// Config hrefs are built with resolve() already.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		else if (list.config.href) goto(list.config.href(item));
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === "Tab" && !event.shiftKey && !event.ctrlKey && !event.altKey) {
			if (complete()) event.preventDefault();
		} else if (event.key === "Enter") {
			// The Command's own Enter would pick the row without our caret and spacing rules.
			event.preventDefault();
			event.stopPropagation();
			if (event.ctrlKey || event.metaKey) openFirst();
			// With nothing to pick, Enter only shows the (already live) results.
			else if (!pickHighlighted()) open = false;
		} else if (event.key === "Escape") {
			// Escape only reaches a dialog around the field once the field is empty and closed.
			// preventDefault alone isn't enough: the dialog library (bits-ui) would still close.
			if (!showPanel && !text) return;
			event.preventDefault();
			event.stopPropagation();
			if (showPanel) open = false;
			else list.query.value = "";
		} else if (event.key === "Home" || event.key === "End") {
			// Keep Home/End for the caret; the Command would move the highlight instead.
			event.stopPropagation();
		} else if (event.code === "Space" && event.ctrlKey) {
			// Ctrl+Space forces the suggestions open, as in code editors, without typing a space.
			// `code`, not `key`: with an input method running, Chromium reports the key as "Process".
			event.preventDefault();
			sync();
			open = true;
		} else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			open = true;
		}
	}

	function handleFocusout(event: FocusEvent) {
		if (!root?.contains(event.relatedTarget as Node | null)) open = false;
	}

	// A tap outside closes the panel and lets go of the field. Phones (iOS above all) keep an
	// input focused when you tap blank space, so focusout alone never fires there.
	$effect(() => {
		if (!showPanel) return;
		const close = (event: PointerEvent) => {
			const target = event.target as Node;
			if (root?.contains(target) || panel?.contains(target)) return;
			open = false;
			input?.blur();
		};
		document.addEventListener("pointerdown", close, true);
		return () => document.removeEventListener("pointerdown", close, true);
	});

	$effect(() => {
		if (!panel || !root) return;
		const el = panel;
		const field = root.querySelector("[data-slot=input-group]");
		if (!field) return;
		let frame = 0;
		let last = "";
		// Every frame while open: the field moves without telling us (fewer results shorten the page
		// and the browser pulls the scroll up with no scroll event; layout above it shifts).
		const place = () => {
			frame = requestAnimationFrame(place);
			const r = field.getBoundingClientRect();
			const key = `${r.left} ${r.width} ${r.bottom} ${window.innerHeight}`;
			if (key === last) return;
			last = key;
			el.style.left = `${r.left}px`;
			el.style.width = `${r.width}px`;
			el.style.top = `${r.bottom + 4}px`;
			el.style.maxHeight = `${Math.max(window.innerHeight - r.bottom - 12, 120)}px`;
		};
		el.showPopover();
		place();
		return () => {
			cancelAnimationFrame(frame);
			if (el.matches(":popover-open")) el.hidePopover();
		};
	});

	// The query also changes from outside (?q= on load, chip taps): re-read caret and scroll then.
	$effect(() => {
		void text;
		sync();
	});
	const filtering = $derived(total !== undefined && list.results.length < total);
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
			<InputGroup.Root class={cn("@container", fieldClass)}>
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
								bind:focused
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
								onkeydown={handleKeydown}
								onfocus={sync}
								onkeyup={sync}
								onclick={() => {
									// A click, not pointerdown: on a phone a scroll that starts on the field
									// sends pointerdown too, but only a real tap sends a click.
									open = true;
									sync();
								}}
								onselect={sync}
								onscroll={sync}
							/>
						{/snippet}
					</CommandPrimitive.Input>
				</div>
				<InputGroup.Addon align="inline-end">
					{#if showOpenHint}
						<!-- A narrow field keeps its room for the text: first the words go, then the keys. -->
						<span
							class="ml-2 hidden shrink-0 items-center gap-1 text-caption whitespace-nowrap @xs:pointer-fine:flex"
						>
							{#each openKeys as key (key)}
								<kbd class="rounded-sm bg-layer-3 px-1 font-sans text-text">{key}</kbd>
							{/each}
							<span class="hidden @md:inline">{t("public.search.top_result")}</span>
						</span>
					{/if}
					{#if text}
						<Button
							size="icon-xs"
							variant="ghost"
							aria-label={t("public.search.clear")}
							onclick={clear}
						>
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
						<CommandPrimitive.Group>
							<CommandPrimitive.GroupHeading class="px-2 pt-2 pb-1 text-label text-text-muted">
								{heading}
							</CommandPrimitive.GroupHeading>
							<CommandPrimitive.GroupItems>
								{#each suggestions as s, i (i)}
									{#if s.kind === "card"}
										<!-- A card: the filter, what it does, and an example (under it on narrow screens). -->
										<Command.Item
											value="card-{s.insert}"
											class="min-h-9 items-start px-2 py-2 sm:items-center"
											onSelect={() => pickCard(s.insert, s.caret, s.final)}
										>
											<code class="shrink-0 font-mono text-body-strong text-accent-color">
												{s.label}
											</code>
											<span
												class="flex min-w-0 flex-1 flex-col gap-1 sm:flex-row sm:items-center sm:gap-2"
											>
												{#if s.description}
													<span class="text-caption text-text-muted">{s.description}</span>
												{/if}
												{#if s.example}
													<code
														class="w-fit rounded-sm bg-layer-3 px-1 font-mono text-caption text-text sm:ml-auto"
													>
														{s.example}
													</code>
												{/if}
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
					</Command.List>
					<p
						class="mt-1 hidden border-t border-layer-3 px-2 pt-2 pb-1 text-caption text-text-muted pointer-fine:block"
					>
						{t("public.search.keys")}
					</p>
				</div>
			{/if}
		</Command.Root>
	</div>
	<!-- The count only while it says something: with nothing filtered out, the page's title (or tab)
	     already gives the total. -->
	{#if filtering || countAction || countLead}
		<div class="flex items-center justify-between gap-2">
			{@render countLead?.()}
			{#if filtering}
				<p class="text-caption text-text-muted tabular-nums">
					{t("public.search.shown", { shown: list.results.length, total: total ?? 0 })}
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
	:global(:where(html:not([data-reduced-motion]))) .suggestions:popover-open {
		transition:
			opacity 150ms var(--ease-out),
			translate 150ms var(--ease-out);
	}

	@starting-style {
		:global(:where(html:not([data-reduced-motion]))) .suggestions:popover-open {
			opacity: 0;
			translate: 0 -4px;
		}
	}
</style>
