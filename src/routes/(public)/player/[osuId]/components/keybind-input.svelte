<script lang="ts">
	import { keyKeybind, mouseKeybind, type Keybind } from "$lib/setup/keybinds";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { cn } from "@brskins/ui/utils";
	import Keycap from "./keycap.svelte";

	// The keyboard editor's osu! key slots. Click a slot, then press a key or a mouse button inside
	// it; the T button swaps the slot for a text box (pen tap, side button) and back.
	let { slots = $bindable() }: { slots: (Keybind | null)[] } = $props();

	let recording = $state<number | null>(null);
	let typing = $state<number | null>(null);
	let typed = $state("");
	let armedAt = 0;
	// The release after a recorded press (and its click/auxclick/contextmenu) comes after recording
	// ends, so mouse events keep being swallowed until then: Back/Forward would navigate otherwise.
	let swallowUntil = 0;

	function startRecording(i: number) {
		recording = i;
		typing = null;
		armedAt = performance.now();
	}

	function onKeyDown(e: KeyboardEvent) {
		if (recording === null) return;
		// Tab leaves as usual; Esc cancels. Anything else is the key.
		if (e.key === "Tab") return void (recording = null);
		e.preventDefault();
		e.stopPropagation();
		if (e.key !== "Escape") slots[recording] = keyKeybind(e);
		recording = null;
	}

	function onMouseDown(e: MouseEvent) {
		// The click that started recording is still on its way; it isn't the key.
		if (recording === null || performance.now() - armedAt < 50) return;
		e.preventDefault();
		e.stopPropagation();
		swallowUntil = performance.now() + 500;
		// A press outside the slot cancels instead of recording.
		const inside = (e.target as Element).closest(`[data-keybind-slot="${recording}"]`);
		if (inside) slots[recording] = mouseKeybind(e.button);
		recording = null;
	}

	function swallow(e: MouseEvent) {
		if (recording !== null || performance.now() < swallowUntil) {
			e.preventDefault();
			e.stopPropagation();
		}
	}

	function commitTyped(i: number) {
		if (typing !== i) return;
		const label = typed.trim();
		if (label) slots[i] = { kind: "text", label };
		typing = null;
		typed = "";
	}
</script>

<svelte:window
	onkeydowncapture={onKeyDown}
	onmousedowncapture={onMouseDown}
	onmouseupcapture={swallow}
	onclickcapture={swallow}
	onauxclickcapture={swallow}
	oncontextmenucapture={swallow}
/>

<fieldset class="flex min-w-0 flex-col gap-2 @md:col-span-2">
	<legend class="mb-2 text-label">osu! keys</legend>
	{#each slots as slot, i (i)}
		<div class="flex items-center gap-2">
			{#if typing === i}
				<!-- svelte-ignore a11y_autofocus -->
				<input
					autofocus
					maxlength={20}
					placeholder="e.g. Pen tap"
					aria-label="Key {i + 1} name"
					class="h-10 min-w-0 flex-1 rounded-md bg-layer-2 px-3 text-body ring-1 ring-layer-4 outline-none placeholder:text-text-muted focus:ring-2 focus:ring-accent-color"
					bind:value={typed}
					onblur={() => commitTyped(i)}
					onkeydown={(e) => {
						if (e.key === "Enter") {
							e.preventDefault();
							commitTyped(i);
						}
						if (e.key === "Escape") {
							e.stopPropagation();
							typing = null;
						}
					}}
				/>
			{:else}
				<button
					type="button"
					data-keybind-slot={i}
					aria-label={recording === i
						? `Key ${i + 1}: press a key or click here`
						: `Key ${i + 1}: ${slot?.label ?? "not set"}. Click to record`}
					class={cn(
						"flex h-10 min-w-0 flex-1 items-center gap-3 rounded-md bg-layer-2 px-3 text-left text-body ring-1 ring-layer-4 transition-colors duration-fast outline-none hover:bg-layer-3 focus-visible:ring-2 focus-visible:ring-accent-color",
						recording === i && "text-accent-color ring-2 ring-accent-color"
					)}
					onclick={() => recording !== i && startRecording(i)}
				>
					<span class="text-caption text-text-muted">Key {i + 1}</span>
					{#if recording === i}
						Press a key or click here…
					{:else if slot}
						<Keycap key={slot} />
					{:else}
						<span class="text-text-muted">Click to record</span>
					{/if}
				</button>
			{/if}
			<!-- Back to an idle slot, never straight into recording. Keeps the text box's focus on
			     press so its blur doesn't run first. -->
			<Button
				variant="ghost"
				size="icon"
				class="text-text-muted hover:bg-layer-3"
				aria-label={typing === i ? "Record instead" : "Type instead"}
				title={typing === i ? "Record instead" : "Type instead"}
				onmousedown={(e: MouseEvent) => e.preventDefault()}
				onclick={() => {
					if (typing === i) return commitTyped(i);
					typing = i;
					recording = null;
					typed = slot?.kind === "text" ? slot.label : "";
				}}
			>
				<Icon name={typing === i ? "circle-dot" : "type"} />
			</Button>
			<Button
				variant="ghost"
				size="icon"
				aria-label="Clear key {i + 1}"
				class={cn("hover:bg-layer-3", !slot && "invisible")}
				onclick={() => (slots[i] = null)}
			>
				<Icon name="x" />
			</Button>
		</div>
	{/each}
</fieldset>
